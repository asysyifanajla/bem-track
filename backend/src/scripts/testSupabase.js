
import supabase from "../config/supabase.js";
import "dotenv/config";

const testSupabase = async () => {
    try {
        const { data, error } = await supabase.storage.listBuckets();

        if (error) {
            throw error;
        }

        console.log("Supabase connected successfully!");

        const bucket = data.find(
            (item) => item.name === process.env.SUPABASE_BUCKET
        );

        if (bucket) {
            console.log("Bucket found:", bucket.name);
            console.log("Supabase Storage is ready!");
        } else {
            console.log("Bucket not found!");
        }
    } catch (error) {
        console.error("Supabase connection failed:", error.message);
    }
};

testSupabase();
