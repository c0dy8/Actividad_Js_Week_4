/************************************************
 * REFERENCIAS AL DOM
 ************************************************/
const form = document.getElementById("productForm");
const nameInput = document.getElementById("name");
const priceInput = document.getElementById("price");
const list = document.getElementById("productList");
const message = document.getElementById("message");
const syncBtn = document.getElementById("syncBtn");

/************************************************
 * CONFIGURACIÓN API
 ************************************************/
const API_URL = "http://localhost:3000/products";

/************************************************
 * ESTADO GLOBAL
 ************************************************/
let products = [];

/************************************************
 * MENSAJES
 ************************************************/
function showMessage(text, type = "success") {
    message.innerHTML = `
        <div class="alert alert-${type}">
            ${text}
        </div>
    `;
    setTimeout(() => message.innerHTML = "", 3000);
}

/************************************************
 * LOCAL STORAGE
 ************************************************/
function saveToLocalStorage() {
    localStorage.setItem("products", JSON.stringify(products));
}

function loadFromLocalStorage() {
    const data = localStorage.getItem("products");
    if (data) {
        products = JSON.parse(data);
        renderProducts();
    }
}

/************************************************
 * RENDERIZAR DOM
 * Producto | Precio | Acciones
 ************************************************/
function renderProducts() {
    list.innerHTML = "";

    products.forEach(product => {
        const li = document.createElement("li");
        li.className = "list-group-item";

        li.innerHTML = `
            <div class="row align-items-center">
                <div class="col-6 fw-semibold">
                    ${product.name}
                </div>
                <div class="col-4 text-muted">
                    $ ${product.price}
                </div>
                <div class="col-2 text-end">
                    <button class="btn btn-warning btn-sm me-1">Editar</button>
                    <button class="btn btn-danger btn-sm">Eliminar</button>
                </div>
            </div>
        `;

        // EDITAR
        li.querySelector(".btn-warning").addEventListener("click", () => {
            nameInput.value = product.name;
            priceInput.value = product.price;
            form.dataset.editingIndex = products.indexOf(product);
        });

        // ELIMINAR
        li.querySelector(".btn-danger").addEventListener("click", () => {
            products = products.filter(p => p !== product);
            saveToLocalStorage();
            renderProducts();
            showMessage("Producto eliminado (local)");
        });

        list.appendChild(li);
    });
}

/************************************************
 * CRUD LOCAL (NO API)
 ************************************************/
function addOrEditProduct(name, price) {
    const editingIndex = form.dataset.editingIndex;

    if (editingIndex !== undefined) {
        // EDITAR LOCAL
        products[editingIndex] = { name, price };
        delete form.dataset.editingIndex;
        showMessage("Producto editado (local)");
    } else {
        // AGREGAR LOCAL
        products.push({ name, price });
        showMessage("Producto agregado (local)");
    }

    saveToLocalStorage();
    renderProducts();
}

/************************************************
 * SINCRONIZAR CON API (AQUÍ SÍ USA FETCH)
 ************************************************/
async function syncWithAPI() {
    try {
        // 1. Obtener productos actuales de la API
        const res = await fetch(API_URL);
        const apiProducts = await res.json();

        // 2. Eliminar todos los productos de la API
        for (const p of apiProducts) {
            await fetch(`${API_URL}/${p.id}`, {
                method: "DELETE"
            });
        }

        // 3. Enviar productos locales a la API
        for (const product of products) {
            await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(product)
            });
        }

        showMessage("Sincronización con API completada");

    } catch (error) {
        console.error(error);
        showMessage("Error al sincronizar con la API", "danger");
    }
}

/************************************************
 * EVENTOS
 ************************************************/
form.addEventListener("submit", e => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const price = Number(priceInput.value);

    if (!name || price <= 0) {
        showMessage("Datos inválidos", "danger");
        return;
    }

    addOrEditProduct(name, price);
    form.reset();
});

syncBtn.addEventListener("click", syncWithAPI);

/************************************************
 * CARGA INICIAL
 ************************************************/
loadFromLocalStorage();
