
const express = require("express");
const cors = require("cors");
const { execFileSync } = require("child_process");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Product inventory managed by the backend
const products = [
    { id: 1, name: "Gaming Mouse", price: 1299, stock: 20 },
    { id: 2, name: "Mechanical Keyboard", price: 2499, stock: 15 },
    { id: 3, name: "Gaming Headset", price: 1899, stock: 12 },
    { id: 4, name: "Gaming Monitor", price: 8999, stock: 8 },
    { id: 5, name: "Gaming Mousepad", price: 599, stock: 30 },
    { id: 6, name: "RGB Microphone", price: 2199, stock: 10 },
    { id: 7, name: "Gaming Controller", price: 1799, stock: 15 },
    { id: 8, name: "Gaming Chair", price: 7499, stock: 5 }
];

// Compile the COBOL program
const cobolSource = path.join(
    __dirname,
    "..",
    "cobol",
    "order_processor.cob"
);

const cobolExecutable = path.join(
    __dirname,
    "order_processor"
);

try {
    execFileSync("cobc", [
        "-x",
        "-free",
        cobolSource,
        "-o",
        cobolExecutable
    ]);

    console.log("COBOL program compiled successfully!");
} catch (error) {
    console.error("COBOL compilation failed:", error.message);
    process.exit(1);
}

// Display available products
app.get("/api/products", (req, res) => {
    res.json(products);
});

// Process customer orders using COBOL
app.post("/api/checkout", (req, res) => {
    try {
        const { items } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty."
            });
        }

        if (items.length > products.length) {
            return res.status(400).json({
                success: false,
                message: "Too many different products."
            });
        }

        // Prepare trusted product information
        const order = [];
        const seenIds = new Set();

        for (const item of items) {
            const id = Number(item.id);
            const quantity = Number(item.quantity);

            const product = products.find(p => p.id === id);

            if (
                !product ||
                !Number.isSafeInteger(quantity) ||
                quantity <= 0 ||
                seenIds.has(id)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid product or quantity."
                });
            }

            if (quantity > product.stock) {
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for ${product.name}.`
                });
            }

            seenIds.add(id);

            order.push({
                ...product,
                quantity
            });
        }

        // Send product data to COBOL through standard input
        const input = [
            order.length,
            ...order.map(item =>
                `${item.id} ${item.quantity} ${item.price} ${item.stock}`
            )
        ].join("\n") + "\n";

        const output = execFileSync(
            cobolExecutable,
            [],
            {
                input,
                encoding: "utf8",
                timeout: 5000
            }
        );

        const lines = output.trim().split(/\r?\n/);

        const results = [];
        let total = null;

        for (const line of lines) {
            const parts = line.split("|");

            if (parts[0] === "ITEM") {
                const [id, quantity, price, subtotal] =
                    parts.slice(1).map(Number);

                const product = products.find(p => p.id === id);

                results.push({
                    id,
                    name: product.name,
                    quantity,
                    price,
                    subtotal
                });
            }

            if (parts[0] === "TOTAL") {
                total = Number(parts[1]);
            }

            if (parts[0] === "ERROR") {
                throw new Error(parts.slice(1).join("|"));
            }
        }

        if (total === null || results.length !== order.length) {
            throw new Error("Invalid response from COBOL.");
        }

        // Update inventory only after successful COBOL processing
        for (const item of order) {
            const product = products.find(p => p.id === item.id);
            product.stock -= item.quantity;
        }

        res.json({
            success: true,
            message: "Order processed successfully!",
            items: results,
            total,
            processedBy: "COBOL"
        });

    } catch (error) {
        console.error("Checkout error:", error.message);

        res.status(500).json({
            success: false,
            message: error.message || "Unable to process your order."
        });
    }
});

app.listen(PORT, () => {
    console.log(`GameTech API running on port ${PORT}`);
});
