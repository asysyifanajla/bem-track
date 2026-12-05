
'use client';

import React, { useEffect, useState } from 'react';
import {
  Cpu,
  Info,
  CheckCircle2,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';

import {
  classifyWithIndoBERT,
  checkIndoBERTStatus,
  mapIndoBERTPredictions,
} from '@/lib/indobert';

import { PROGRAM_CATEGORIES } from '@/lib/constants';
import { ProgramCategory } from '@/types/program';

interface AutoTagPreviewProps {
  title?: string;
  description: string;
  onApplyTags?: (categories: ProgramCategory[]) => void;
}

export default function AutoTagPreview({
  title = '',
  description,
  onApplyTags,
}: AutoTagPreviewProps) {
  const hasContent =
    description.trim().length > 15 || title.trim().length > 5;

  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [serviceStatus, setServiceStatus] = useState<
    'checking' | 'online' | 'offline'
  >('checking');

  const [predictedTags, setPredictedTags] = useState<
    Array<{ label: string; confidence: number; category?: string }>
  >([]);

  // Check IndoBERT service status
  useEffect(() => {
    let isMounted = true;

    checkIndoBERTStatus().then((res) => {
      if (isMounted) {
        setServiceStatus(
          res.status === 'online' ? 'online' : 'offline'
        );
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Debounced IndoBERT prediction
  useEffect(() => {
    if (!hasContent) {
      setPredictedTags([]);
      setIsAnalyzing(false);
      return;
    }

    let isMounted = true;

    const timer = setTimeout(async () => {
      setIsAnalyzing(true);

      const result = await classifyWithIndoBERT({
        title,
        description,
      });

      if (!isMounted) return;

      if (result) {
        const mappedPredictions = mapIndoBERTPredictions(result);

        const formattedTags = mappedPredictions.map((prediction) => ({
          label: prediction.category,
          category: prediction.category,
          confidence: prediction.confidence,
        }));

        setPredictedTags(formattedTags);
        setServiceStatus('online');
      } else {
        setPredictedTags([]);
        setServiceStatus('offline');
      }

      setIsAnalyzing(false);
    }, 600);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [title, description, hasContent]);

  // Apply predicted categories to the form
  const handleApplyTags = () => {
    if (!onApplyTags) return;

    const mappedCategories: ProgramCategory[] = predictedTags
      .map((tag) => tag.category)
      .filter(
        (category): category is ProgramCategory =>
          PROGRAM_CATEGORIES.some((cat) => cat.value === category)
      );

    onApplyTags(mappedCategories);
  };

  return (
    <div className="bg-[#FAF7F1] border border-[#E8DFD3] rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-white border border-[#E8DFD3] flex items-center justify-center text-[#6E2639] shadow-2xs">
            <Cpu className="w-4 h-4" />
          </div>

          <div>
            <h4 className="text-xs sm:text-sm font-bold text-[#352A28]">
              Rekomendasi Kategori IndoBERT (Multi-Label)
            </h4>

            <p className="text-[11px] text-[#8A817B]">
              Klasifikasi otomatis judul &amp; deskripsi proposal berbasis Transformer IndoBERT
            </p>
          </div>
        </div>

        <span
          className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${serviceStatus === 'online'
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
            : serviceStatus === 'checking'
              ? 'bg-blue-50 text-blue-700 border-blue-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
        >
          {serviceStatus === 'online'
            ? 'Layanan Online'
            : serviceStatus === 'checking'
              ? 'Memeriksa Layanan'
              : 'Layanan Standby'}
        </span>
      </div>

      {!hasContent ? (
        <div className="flex items-center gap-2 text-xs text-[#8A817B] p-3 bg-white/70 rounded-xl border border-[#E8DFD3]/60">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            Ketikkan <strong>Judul</strong> dan{' '}
            <strong>Deskripsi Program</strong> di atas untuk memicu
            inferensi model IndoBERT.
          </span>
        </div>
      ) : isAnalyzing ? (
        <div className="flex items-center gap-2.5 text-xs text-[#6E2639] p-3 bg-white rounded-xl border border-[#6E2639]/20 shadow-2xs">
          <span className="w-2.5 h-2.5 rounded-full bg-[#6E2639] animate-ping" />
          <span className="font-semibold">
            Mengirim teks ke microservice IndoBERT (POST /predict)...
          </span>
        </div>
      ) : predictedTags.length > 0 ? (
        <div className="p-3 bg-white rounded-xl border border-emerald-200 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Prediksi Kategori Terdeteksi:</span>
            </div>

            {onApplyTags && (
              <button
                type="button"
                onClick={handleApplyTags}
                className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 cursor-pointer"
              >
                Gunakan Rekomendasi Ini
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {predictedTags.map((tag, idx) => (
              <div
                key={idx}
                className="inline-flex items-center gap-1.5 bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-xs px-2.5 py-1 rounded-lg"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />

                <span className="font-semibold">{tag.label}</span>

                <span className="text-[10px] text-emerald-700 font-mono">
                  {(tag.confidence * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-3 bg-white rounded-xl border border-[#E8DFD3] space-y-2 text-xs leading-relaxed text-[#756C69]">
          <div className="flex items-start gap-2 text-amber-800 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />

            <div>
              <p className="font-bold text-[#352A28]">
                Layanan IndoBERT Standby
              </p>

              <p className="text-[11px] text-[#756C69] mt-0.5">
                Prediksi belum tersedia. Pastikan FastAPI
                IndoBERT berjalan dan endpoint inferensi
                dapat diakses. Kamu tetap dapat memilih
                kategori secara manual.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-[#E8DFD3]/80">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A817B] mb-1.5">
          5 Kategori Multi-Label Resmi (Proposal Skripsi):
        </p>

        <div className="flex flex-wrap gap-1.5">
          {PROGRAM_CATEGORIES.map((cat) => (
            <span
              key={cat.value}
              className="text-[10px] bg-white border border-[#E8DFD3] text-[#352A28] px-2 py-0.5 rounded-md font-medium"
              title={cat.label}
            >
              {cat.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
