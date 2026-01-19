import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// --- DATABASE CONNECTION LOGIC (Images 2 and 3) ---
let isConnected = false; 

async function connectToMongoDB() {
    if (isConnected) return; // Optimization to prevent multiple connections

    try {
        await mongoose.connect(process.env.MONGO_URI || '', {
            // These options are often default in newer Mongoose versions but kept for consistency
            useNewUrlParser: true,
            useUnifiedTopology: true,
        } as any);
        
        isConnected = true;
        console.log('Connected to MongoDB');
    } catch (error) {
        console.error('Error connecting to MongoDB:', error);
    }
}

// Middleware to ensure DB is connected before processing requests (Image 2)
app.use(async (req: Request, res: Response, next: NextFunction) => {
    if (!isConnected) {
        await connectToMongoDB();
    }
    next();
});

// --- SCHEMA & MODEL ---
const ClientSchema = new mongoose.Schema({
    date: String,
    name: String,
    phone: String,
    amount: Number,
    roi: Number,
    profit: Number
}, { timestamps: true });

const Client = mongoose.model('Client', ClientSchema);

// --- ROUTES ---

app.get('/api/clients', async (req: Request, res: Response) => {
    try {
        const clients = await Client.find().sort({ createdAt: -1 });
        res.json(clients);
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch clients" });
    }
});

app.post('/api/clients', async (req: Request, res: Response) => {
    try {
        const newClient = new Client(req.body);
        await newClient.save();
        res.json(newClient);
    } catch (err) {
        res.status(400).json({ error: "Failed to add client" });
    }
});

app.put('/api/clients/:id', async (req: Request, res: Response) => {
    try {
        const updated = await Client.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ error: "Update failed" });
    }
});

app.delete('/api/clients/:id', async (req: Request, res: Response) => {
    try {
        await Client.findByIdAndDelete(req.params.id);
        res.json({ message: "Deleted" });
    } catch (err) {
        res.status(400).json({ error: "Delete failed" });
    }
});

// --- VERCEL EXPORT (Image 1) ---
// Do not use app.listen() in Vercel
// The code below allows local testing while supporting Vercel deployment
if (process.env.NODE_ENV !== 'production') {
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

export default app; // For TypeScript/ESM environments
// module.exports = app; // Use this if you hit compatibility issues with Vercel's wrapper