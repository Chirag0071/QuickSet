/**
 * QuickBite Reserve - Client-side Gastronomic Catalog & Cart Interactions
 */

// Module export support for headless testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    calculateCartTotals: function(cartItems, threshold = 50.00, fee = 4.99) {
      const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      let deliveryFee = 0;
      if (subtotal > 0) {
        deliveryFee = subtotal >= threshold ? 0 : fee;
      }
      const total = subtotal + deliveryFee;
      const totalItemCount = cartItems.reduce((count, item) => count + item.quantity, 0);
      return {
        subtotal: Number(subtotal.toFixed(2)),
        deliveryFee: Number(deliveryFee.toFixed(2)),
        total: Number(total.toFixed(2)),
        totalItemCount
      };
    }
  };
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------------------
    // State Management
    // -------------------------------------------------------------------------
    let cart = [];
    let activeCategory = 'all';
    let searchQuery = '';
    const DELIVERY_THRESHOLD = 50.00;
    const BASE_DELIVERY_FEE = 4.99;

    // -------------------------------------------------------------------------
    // DOM Elements
    // -------------------------------------------------------------------------
    const cartCountBadge = document.getElementById('cart-count');
    const cartItemsList = document.getElementById('cart-items');
    const subtotalPriceEl = document.getElementById('subtotal-price');
    const deliveryFeeEl = document.getElementById('delivery-fee');
    const totalPriceEl = document.getElementById('total-price');
    const clearCartBtn = document.getElementById('clear-cart-btn');
    const checkoutBtn = document.getElementById('checkout-btn');
    const cartNavLink = document.getElementById('cart-nav-link');

    const menuGrid = document.getElementById('menu-grid');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
    const noResultsEl = document.getElementById('no-results');

    const checkoutModal = document.getElementById('checkout-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const cancelOrderBtn = document.getElementById('cancel-order-btn');
    const checkoutForm = document.getElementById('checkout-form');
    const modalTotalPriceEl = document.getElementById('modal-total-price');
    const toastContainer = document.getElementById('toast-container');
    const cardFieldsContainer = document.getElementById('card-fields');
    const paymentRadioButtons = document.querySelectorAll('input[name="payment-method"]');

    // Form Inputs
    const customerNameInput = document.getElementById('customer-name');
    const customerPhoneInput = document.getElementById('customer-phone');
    const customerAddressInput = document.getElementById('customer-address');
    const customerCityInput = document.getElementById('customer-city');
    const customerZipInput = document.getElementById('customer-zip');
    const cardNumberInput = document.getElementById('card-number');
    const cardExpiryInput = document.getElementById('card-expiry');
    const cardCvvInput = document.getElementById('card-cvv');

    // Error Elements
    const nameError = document.getElementById('name-error');
    const phoneError = document.getElementById('phone-error');
    const addressError = document.getElementById('address-error');
    const cityError = document.getElementById('city-error');
    const zipError = document.getElementById('zip-error');
    const cardError = document.getElementById('card-error');
    const expiryError = document.getElementById('expiry-error');
    const cvvError = document.getElementById('cvv-error');

    // -------------------------------------------------------------------------
    // Toast Notification Helper
    // -------------------------------------------------------------------------
    function showToast(message, type = 'info') {
      if (!toastContainer) return;

      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;
      toast.setAttribute('role', 'alert');

      let icon = '✦';
      if (type === 'success') icon = '⚜';
      if (type === 'error') icon = '⚠';

      toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <span class="toast-msg">${message}</span>
      `;

      toastContainer.appendChild(toast);

      setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => {
          if (toast.parentNode) {
            toast.remove();
          }
        }, 300);
      }, 3200);
    }

    // -------------------------------------------------------------------------
    // Cart Calculation and UI Updates
    // -------------------------------------------------------------------------
    function calculateCartTotals() {
      const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      let deliveryFee = 0;
      if (subtotal > 0) {
        deliveryFee = subtotal >= DELIVERY_THRESHOLD ? 0 : BASE_DELIVERY_FEE;
      }
      const total = subtotal + deliveryFee;
      const totalItemCount = cart.reduce((count, item) => count + item.quantity, 0);

      return {
        subtotal,
        deliveryFee,
        total,
        totalItemCount
      };
    }

    function updateCartUI() {
      const { subtotal, deliveryFee, total, totalItemCount } = calculateCartTotals();

      // Update Badge & Totals
      if (cartCountBadge) cartCountBadge.textContent = totalItemCount;
      if (subtotalPriceEl) subtotalPriceEl.textContent = `$${subtotal.toFixed(2)}`;
      if (deliveryFeeEl) {
        if (subtotal === 0) {
          deliveryFeeEl.textContent = '$0.00';
        } else if (deliveryFee === 0) {
          deliveryFeeEl.innerHTML = '<span style="color:#e5c158;font-weight:700;">COMPLIMENTARY</span>';
        } else {
          deliveryFeeEl.textContent = `$${deliveryFee.toFixed(2)}`;
        }
      }
      if (totalPriceEl) totalPriceEl.textContent = `$${total.toFixed(2)}`;
      if (modalTotalPriceEl) modalTotalPriceEl.textContent = `$${total.toFixed(2)}`;

      // Update Checkout Button State
      if (checkoutBtn) {
        checkoutBtn.disabled = cart.length === 0;
      }

      // Render Cart Items
      if (!cartItemsList) return;
      cartItemsList.innerHTML = '';

      if (cart.length === 0) {
        const emptyLi = document.createElement('li');
        emptyLi.className = 'empty-msg';
        emptyLi.textContent = 'Your culinary basket is empty';
        cartItemsList.appendChild(emptyLi);
        return;
      }

      cart.forEach(item => {
        const li = document.createElement('li');
        li.className = 'cart-item';
        li.dataset.id = item.id;

        const itemTotal = (item.price * item.quantity).toFixed(2);

        li.innerHTML = `
          <div class="cart-item-details">
            <div class="cart-item-name" title="${item.name}">${item.name}</div>
            <div class="cart-item-price">$${item.price.toFixed(2)} &times; ${item.quantity} = <strong>$${itemTotal}</strong></div>
          </div>
          <div class="cart-item-actions">
            <button type="button" class="qty-btn" data-action="decrease" data-id="${item.id}" aria-label="Decrease quantity of ${item.name}">&minus;</button>
            <span class="cart-item-qty">${item.quantity}</span>
            <button type="button" class="qty-btn" data-action="increase" data-id="${item.id}" aria-label="Increase quantity of ${item.name}">&plus;</button>
            <button type="button" class="btn-remove-item" data-action="remove" data-id="${item.id}" aria-label="Remove ${item.name} from basket" title="Remove">&times;</button>
          </div>
        `;
        cartItemsList.appendChild(li);
      });
    }

    // -------------------------------------------------------------------------
    // Cart Mutation Actions
    // -------------------------------------------------------------------------
    function addToCart(dishId) {
      const card = document.querySelector(`.food-card[data-id="${dishId}"]`);
      if (!card) return;

      const name = card.dataset.name;
      const price = parseFloat(card.dataset.price) || 0;
      const existingItem = cart.find(item => item.id === String(dishId));

      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.push({
          id: String(dishId),
          name,
          price,
          quantity: 1
        });
      }

      updateCartUI();
      showToast(`Added "${name}" to your basket.`, 'success');
    }

    function increaseQuantity(dishId) {
      const item = cart.find(i => i.id === String(dishId));
      if (item) {
        item.quantity += 1;
        updateCartUI();
      }
    }

    function decreaseQuantity(dishId) {
      const item = cart.find(i => i.id === String(dishId));
      if (!item) return;

      if (item.quantity > 1) {
        item.quantity -= 1;
      } else {
        cart = cart.filter(i => i.id !== String(dishId));
        showToast(`Removed "${item.name}" from basket.`, 'info');
      }
      updateCartUI();
    }

    function removeFromCart(dishId) {
      const item = cart.find(i => i.id === String(dishId));
      if (item) {
        cart = cart.filter(i => i.id !== String(dishId));
        updateCartUI();
        showToast(`Removed "${item.name}" from basket.`, 'info');
      }
    }

    function clearCart() {
      if (cart.length === 0) return;
      cart = [];
      updateCartUI();
      showToast('Order basket cleared.', 'info');
    }

    // -------------------------------------------------------------------------
    // Search and Filter Dishes
    // -------------------------------------------------------------------------
    function filterDishes() {
      const query = searchQuery.trim().toLowerCase();
      const foodCards = Array.from(document.querySelectorAll('.food-card'));
      let visibleCount = 0;

      foodCards.forEach(card => {
        const cardCategory = card.dataset.category || '';
        const cardName = (card.dataset.name || '').toLowerCase();
        const cardDesc = (card.querySelector('.dish-desc')?.textContent || '').toLowerCase();

        const matchesCategory = (activeCategory === 'all' || cardCategory === activeCategory);
        const matchesSearch = query === '' || cardName.includes(query) || cardDesc.includes(query);

        if (matchesCategory && matchesSearch) {
          card.classList.remove('hidden');
          visibleCount++;
        } else {
          card.classList.add('hidden');
        }
      });

      if (noResultsEl) {
        if (visibleCount === 0) {
          noResultsEl.classList.remove('hidden');
        } else {
          noResultsEl.classList.add('hidden');
        }
      }
    }

    // -------------------------------------------------------------------------
    // Checkout Modal & Form Validation
    // -------------------------------------------------------------------------
    function openCheckoutModal() {
      if (cart.length === 0) {
        showToast('Your basket is empty. Please select items first.', 'error');
        return;
      }
      updateCartUI();
      clearValidationErrors();
      if (checkoutModal) {
        checkoutModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
      }
      if (customerNameInput) customerNameInput.focus();
    }

    function closeCheckoutModal() {
      if (checkoutModal) {
        checkoutModal.classList.add('hidden');
        document.body.style.overflow = '';
      }
      clearValidationErrors();
    }

    function clearValidationErrors() {
      const errorElements = [
        nameError, phoneError, addressError, cityError,
        zipError, cardError, expiryError, cvvError
      ];
      errorElements.forEach(el => {
        if (el) el.textContent = '';
      });
    }

    function validateCheckoutForm() {
      clearValidationErrors();
      let isValid = true;

      // Name validation
      const nameVal = customerNameInput?.value.trim() || '';
      if (nameVal.length < 2) {
        if (nameError) nameError.textContent = 'Please enter guest name (at least 2 letters).';
        isValid = false;
      }

      // Phone validation
      const phoneVal = customerPhoneInput?.value.trim() || '';
      const phoneDigits = phoneVal.replace(/\D/g, '');
      if (phoneDigits.length < 10) {
        if (phoneError) phoneError.textContent = 'Please enter a telephone number with at least 10 digits.';
        isValid = false;
      }

      // Address validation
      const addressVal = customerAddressInput?.value.trim() || '';
      if (addressVal.length < 5) {
        if (addressError) addressError.textContent = 'Please enter residence delivery street address.';
        isValid = false;
      }

      // City validation
      const cityVal = customerCityInput?.value.trim() || '';
      if (cityVal.length < 2) {
        if (cityError) cityError.textContent = 'Please provide destination city.';
        isValid = false;
      }

      // Zip validation
      const zipVal = customerZipInput?.value.trim() || '';
      if (zipVal.length < 4) {
        if (zipError) zipError.textContent = 'Please provide a valid postal code.';
        isValid = false;
      }

      // Payment validation if card selected
      const selectedPayment = document.querySelector('input[name="payment-method"]:checked')?.value || 'card';
      if (selectedPayment === 'card') {
        const cardVal = cardNumberInput?.value.replace(/\s+/g, '') || '';
        if (cardVal.length < 13 || !/^\d+$/.test(cardVal)) {
          if (cardError) cardError.textContent = 'Please enter a valid card number (13-19 digits).';
          isValid = false;
        }

        const expiryVal = cardExpiryInput?.value.trim() || '';
        if (!/^\d{2}\/\d{2}$/.test(expiryVal)) {
          if (expiryError) expiryError.textContent = 'Expiry must be in MM/YY format.';
          isValid = false;
        }

        const cvvVal = cardCvvInput?.value.trim() || '';
        if (cvvVal.length < 3 || !/^\d+$/.test(cvvVal)) {
          if (cvvError) cvvError.textContent = 'CVV must be 3 or 4 digits.';
          isValid = false;
        }
      }

      return isValid;
    }

    // -------------------------------------------------------------------------
    // Event Listeners
    // -------------------------------------------------------------------------
    // Delegated add-to-cart clicks
    if (menuGrid) {
      menuGrid.addEventListener('click', (e) => {
        const addBtn = e.target.closest('.add-btn');
        if (addBtn) {
          const dishId = addBtn.dataset.id;
          if (dishId) addToCart(dishId);
        }
      });
    }

    // Delegated cart item quantity and remove actions
    if (cartItemsList) {
      cartItemsList.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;

        const action = btn.dataset.action;
        const dishId = btn.dataset.id;
        if (!dishId || !action) return;

        if (action === 'increase') {
          increaseQuantity(dishId);
        } else if (action === 'decrease') {
          decreaseQuantity(dishId);
        } else if (action === 'remove') {
          removeFromCart(dishId);
        }
      });
    }

    // Clear cart button
    if (clearCartBtn) {
      clearCartBtn.addEventListener('click', clearCart);
    }

    // Search input & clear button
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        filterDishes();
      });
    }

    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', () => {
        if (searchInput) {
          searchInput.value = '';
          searchQuery = '';
          filterDishes();
          searchInput.focus();
        }
      });
    }

    // Category filter buttons
    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeCategory = btn.dataset.category || 'all';
        filterDishes();
      });
    });

    // Cart nav link scroll
    if (cartNavLink) {
      cartNavLink.addEventListener('click', (e) => {
        e.preventDefault();
        const cartEl = document.getElementById('cart');
        if (cartEl) {
          cartEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    // Checkout modal open / close
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', openCheckoutModal);
    }
    if (closeModalBtn) {
      closeModalBtn.addEventListener('click', closeCheckoutModal);
    }
    if (cancelOrderBtn) {
      cancelOrderBtn.addEventListener('click', closeCheckoutModal);
    }
    if (checkoutModal) {
      checkoutModal.addEventListener('click', (e) => {
        if (e.target === checkoutModal) closeCheckoutModal();
      });
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && checkoutModal && !checkoutModal.classList.contains('hidden')) {
        closeCheckoutModal();
      }
    });

    // Payment method toggle
    paymentRadioButtons.forEach(radio => {
      radio.addEventListener('change', () => {
        if (cardFieldsContainer) {
          if (radio.value === 'card' && radio.checked) {
            cardFieldsContainer.style.display = 'block';
          } else if (radio.value === 'cod' && radio.checked) {
            cardFieldsContainer.style.display = 'none';
          }
        }
      });
    });

    // Input formatters for card details
    if (cardNumberInput) {
      cardNumberInput.addEventListener('input', (e) => {
        let val = e.target.value.replace(/\D/g, '').slice(0, 16);
        val = val.replace(/(.{4})/g, '$1 ').trim();
        e.target.value = val;
      });
    }

    if (cardExpiryInput) {
      cardExpiryInput.addEventListener('input', (e) => {
        let val = e.target.value.replace(/\D/g, '').slice(0, 4);
        if (val.length > 2) {
          val = `${val.slice(0, 2)}/${val.slice(2)}`;
        }
        e.target.value = val;
      });
    }

    // Checkout Form Submission
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!validateCheckoutForm()) return;

        const guestName = customerNameInput?.value.trim() || 'Valued Guest';
        showToast(`Order confirmed for ${guestName}. Concierge has dispatched your selection.`, 'success');

        cart = [];
        updateCartUI();
        checkoutForm.reset();
        closeCheckoutModal();
      });
    }

    // Initial state setup
    updateCartUI();
  });
}
