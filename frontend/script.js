
const products = [
    {
        id: 1,
        name: "Gaming Mouse",
        price: 1299,
        stock: 20,
        image: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=500"
    },
    {
        id: 2,
        name: "Mechanical Keyboard",
        price: 2499,
        stock: 15,
        image: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=500"
    },
    {
        id: 3,
        name: "Gaming Headset",
        price: 1899,
        stock: 12,
        image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500"
    },
    {
        id: 4,
        name: "Gaming Monitor",
        price: 8999,
        stock: 8,
        image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500"
    },
    {
        id: 5,
        name: "Gaming Mousepad",
        price: 599,
        stock: 30,
        image: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=500"
    },
    {
        id: 6,
        name: "RGB Microphone",
        price: 2199,
        stock: 10,
        image: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=500"
    },
    {
        id: 7,
        name: "Gaming Controller",
        price: 1799,
        stock: 15,
        image: "https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?w=500"
    },
    {
        id: 8,
        name: "Gaming Chair",
        price: 7499,
        stock: 5,
        image: "https://images.unsplash.com/photo-1598300056393-4aac492f4344?w=500"
    }
];

let cart = [];

const productList = document.getElementById("product-list");
const cartItems = document.getElementById("cart-items");

function formatPrice(price) {
    return "₱" + price.toLocaleString("en-PH", {
        minimumFractionDigits: 2
    });
}

// Display all products
function displayProducts() {
    productList.innerHTML = products.map(product => `
        <div class="product-card">
            <img
                src="${product.image}"
                alt="${product.name}"
                class="product-image"
            >

            <div class="product-info">
                <h3>${product.name}</h3>

                <p class="product-price">
                    ${formatPrice(product.price)}
                </p>

                <p class="stock">
                    Available Stock: ${product.stock}
                </p>

                <button
                    class="add-button"
                    onclick="addToCart(${product.id})"
                    ${product.stock === 0 ? "disabled" : ""}
                >
                    ${product.stock === 0 ? "OUT OF STOCK" : "ADD TO CART"}
                </button>
            </div>
        </div>
    `).join("");
}

// Add product to shopping cart
function addToCart(id) {
    const product = products.find(item => item.id === id);

    const existingItem = cart.find(item => item.id === id);

    const currentQuantity = existingItem
        ? existingItem.quantity
        : 0;

    if (currentQuantity >= product.stock) {
        alert("You cannot add more than the available stock.");
        return;
    }

    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1
        });
    }

    renderCart();
}

// Change product quantity
function changeQuantity(id, amount) {
    const item = cart.find(item => item.id === id);
    const product = products.find(product => product.id === id);

    if (!item) return;

    const newQuantity = item.quantity + amount;

    if (newQuantity <= 0) {
        cart = cart.filter(item => item.id !== id);
    } else if (newQuantity <= product.stock) {
        item.quantity = newQuantity;
    } else {
        alert("You have reached the available stock limit.");
    }

    renderCart();
}

// Remove product
function removeItem(id) {
    cart = cart.filter(item => item.id !== id);
    renderCart();
}

// Display shopping cart and order summary
function renderCart() {
    let totalItems = 0;
    let totalPrice = 0;

    if (cart.length === 0) {
        cartItems.innerHTML =
            '<p class="empty-cart">Your shopping cart is empty.</p>';
    } else {
        cartItems.innerHTML = cart.map(item => {
            const subtotal = item.price * item.quantity;

            totalItems += item.quantity;
            totalPrice += subtotal;

            return `
                <div class="cart-item">
                    <div>
                        <h4>${item.name}</h4>
                        <p>${formatPrice(item.price)} each</p>
                        <p>Subtotal: ${formatPrice(subtotal)}</p>
                    </div>

                    <div class="quantity-controls">
                        <button onclick="changeQuantity(${item.id}, -1)">−</button>
                        <span>${item.quantity}</span>
                        <button onclick="changeQuantity(${item.id}, 1)">+</button>
                        <button
                            class="remove-button"
                            onclick="removeItem(${item.id})"
                        >
                            Remove
                        </button>
                    </div>
                </div>
            `;
        }).join("");
    }

    document.getElementById("cart-count").textContent = totalItems;
    document.getElementById("total-items").textContent = totalItems;
    document.getElementById("total-price").textContent =
        formatPrice(totalPrice);
}


// Checkout using the Node.js API and COBOL
document.getElementById("checkout-button").addEventListener("click", async () => {
    const message = document.getElementById("checkout-message");
    const button = document.getElementById("checkout-button");

    if (cart.length === 0) {
        message.textContent = "Please add products to your cart first.";
        return;
    }

    button.disabled = true;
    button.textContent = "PROCESSING ORDER...";
    message.textContent = "Sending order to COBOL backend...";

    try {
        const response = await fetch(
            "https://silver-memory-7gxw5xjvvqp3xgpw-3000.app.github.dev/api/checkout",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    items: cart.map(item => ({
                        id: item.id,
                        quantity: item.quantity
                    }))
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Checkout failed.");
        }

        let orderDetails = result.items.map(item =>
            `${item.name} x ${item.quantity} = ${formatPrice(item.subtotal)}`
        ).join("\n");

        alert(
            "ORDER SUCCESSFUL!\n\n" +
            orderDetails +
            "\n\nTOTAL: " + formatPrice(result.total) +
            "\n\nProcessed by: " + result.processedBy
        );

        // Update displayed stock from backend response
        result.items.forEach(item => {
            const product = products.find(p => p.id === item.id);
            if (product) {
                product.stock -= item.quantity;
            }
        });

        cart = [];
        displayProducts();
        renderCart();

        message.textContent =
            "Order successfully processed by COBOL!";

    } catch (error) {
        message.textContent = error.message;
    } finally {
        button.disabled = false;
        button.textContent = "PROCEED TO CHECKOUT";
    }
});
// Initialize website
displayProducts();
renderCart();