
import mongoose from "mongoose";

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected database:", mongoose.connection.name);

        console.log("MongoDB connected successfully");
    } 
catch (error) {
    console.error("\n========== FULL MONGODB ERROR ==========");

    console.error("ERROR NAME:", error.name);
    console.error("ERROR CODE:", error.code);
    console.error("ERROR MESSAGE:", error.message);
    console.error("ERROR REASON:", error.reason);

    console.error("\nFULL ERROR DETAILS:");
    console.error(error);

    console.error("\nERROR STACK:");
    console.error(error.stack);

    if (error.reason?.servers) {
        for (const [host, server] of error.reason.servers) {
            console.error("\nSERVER:", host);
            console.error("SERVER ERROR:", server.error);
        }
    }

    console.error("\n========================================");

    process.exit(1);
}

};

export default connectDB;
