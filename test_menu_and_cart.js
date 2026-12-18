/**
 * Test Suite: Menu Data Integrity and Cart Calculations
 * QuickBite Reserve Gastronomie
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { calculateCartTotals } = require('./app2.js');

// ANSI color codes for terminal reporting
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const BOLD = '\x1b[1m';
const RESET = '\x1b[0m';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function describe(suiteName, fn) {
  console.log(`\n${CYAN}${BOLD}=== ${suiteName} ===${RESET}`);
  fn();
}

function it(testName, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`  ${GREEN}✔${RESET} ${testName}`);
  } catch (err) {
    failedTests++;
    console.error(`  ${RED}✖ ${testName}${RESET}`);
    console.error(`    ${RED}${err.message}${RESET}`);
  }
}

// Load app.html
const htmlPath = path.join(__dirname, 'app.html');
const htmlContent = fs.readFileSync(htmlPath, 'utf8');

// Load app1.css
const cssPath = path.join(__dirname, 'app1.css');
const cssContent = fs.readFileSync(cssPath, 'utf8');

// Helper to extract food cards and attributes from app.html
function parseFoodCards(html) {
  const cardRegex = /<article\s+class="food-card"([\s\S]*?)<\/article>/g;
  const cards = [];
  let match;

  while ((match = cardRegex.exec(html)) !== null) {
    const cardAttrs = match[1];
    const cardHtml = match[0];

    const idMatch = cardAttrs.match(/data-id="([^"]*)"/);
    const categoryMatch = cardAttrs.match(/data-category="([^"]*)"/);
    const nameMatch = cardAttrs.match(/data-name="([^"]*)"/);
    const priceMatch = cardAttrs.match(/data-price="([^"]*)"/);

    const titleMatch = cardHtml.match(/<h3>([^<]+)<\/h3>/);
    const badgeMatch = cardHtml.match(/<div class="food-badge">([^<]+)<\/div>/);
    const descMatch = cardHtml.match(/<p class="dish-desc">([^<]+)<\/p>/);

    cards.push({
      id: idMatch ? idMatch[1] : null,
      category: categoryMatch ? categoryMatch[1] : null,
      name: nameMatch ? nameMatch[1] : null,
      price: priceMatch ? priceMatch[1] : null,
      titleText: titleMatch ? titleMatch[1].trim() : null,
      badgeText: badgeMatch ? badgeMatch[1].trim() : null,
      descText: descMatch ? descMatch[1].trim() : null,
      rawHtml: cardHtml
    });
  }
  return cards;
}

// Helper to extract filter categories from app.html
function parseFilterCategories(html) {
  const filterRegex = /<button\s+class="filter-btn[^"]*"\s+data-category="([^"]+)"/g;
  const categories = [];
  let match;
  while ((match = filterRegex.exec(html)) !== null) {
    categories.push(match[1]);
  }
  return categories;
}

const foodCards = parseFoodCards(htmlContent);
const filterCategories = parseFilterCategories(htmlContent);

// =========================================================================
// TEST SUITE 1: HTML Menu Data Integrity
// =========================================================================
describe('Menu Data Integrity in app.html', () => {
  it('should find food cards in the catalog', () => {
    assert.ok(foodCards.length >= 15, `Expected at least 15 food cards, found ${foodCards.length}`);
  });

  it('should have non-empty data attributes on every card', () => {
    foodCards.forEach((card, index) => {
      assert.ok(card.id !== null && card.id.trim() !== '', `Card at index ${index} is missing data-id`);
      assert.ok(card.category !== null && card.category.trim() !== '', `Card ${card.id} is missing data-category`);
      assert.ok(card.name !== null && card.name.trim() !== '', `Card ${card.id} is missing data-name`);
      assert.ok(card.price !== null && card.price.trim() !== '', `Card ${card.id} is missing data-price`);
    });
  });

  it('should have unique data-id for every food card', () => {
    const idSet = new Set();
    foodCards.forEach(card => {
      assert.ok(!idSet.has(card.id), `Duplicate data-id found: ${card.id}`);
      idSet.add(card.id);
    });
  });

  it('should have positive floating-point prices on all cards', () => {
    foodCards.forEach(card => {
      const priceNum = parseFloat(card.price);
      assert.ok(!isNaN(priceNum), `Card ${card.id} (${card.name}) price is NaN: ${card.price}`);
      assert.ok(priceNum > 0, `Card ${card.id} (${card.name}) price must be positive, got ${priceNum}`);
    });
  });

  it('should have filter buttons matching all food card categories', () => {
    assert.ok(filterCategories.includes('all'), 'Filter buttons should include "all"');
    const nonAllCategories = filterCategories.filter(cat => cat !== 'all');
    assert.ok(nonAllCategories.length >= 5, `Expected at least 5 category filters, found ${nonAllCategories.length}`);

    foodCards.forEach(card => {
      assert.ok(
        nonAllCategories.includes(card.category),
        `Card ${card.id} (${card.name}) category "${card.category}" does not match any filter button: [${nonAllCategories.join(', ')}]`
      );
    });
  });

  it('should include all new luxury items with premium badges and descriptions', () => {
    const luxuryItems = [
      { id: '9', name: 'Truffle Wagyu Smash Burger' },
      { id: '10', name: 'Maine Lobster & Burrata Flatbread' },
      { id: '11', name: 'Saffron Herb Roasted Chicken' },
      { id: '12', name: 'Caviar & Citrus Salad' },
      { id: '13', name: 'Gold Leaf Madagascar Vanilla Bean Mousse' },
      { id: '14', name: 'Duck Confit & Foie Gras Burger' },
      { id: '15', name: 'Wild Morel & Black Truffle Tart' }
    ];

    luxuryItems.forEach(expected => {
      const found = foodCards.find(c => c.id === expected.id);
      assert.ok(found, `Expected luxury item with ID ${expected.id} (${expected.name}) not found`);
      assert.strictEqual(found.name, expected.name, `Card ID ${expected.id} name mismatch`);
      assert.ok(found.badgeText && found.badgeText.length > 0, `Luxury item ${found.name} is missing a badge`);
      assert.ok(found.descText && found.descText.length > 20, `Luxury item ${found.name} description is too short`);
      assert.ok(parseFloat(found.price) >= 15.00, `Luxury item ${found.name} should reflect upscale pricing (>= 15.00), got ${found.price}`);
    });
  });
});

// =========================================================================
// TEST SUITE 2: Search and Category Filtering Simulation
// =========================================================================
describe('Catalog Filtering and Search Semantics', () => {
  it('should filter cards properly by each category', () => {
    const categories = ['burgers', 'pizza', 'chicken', 'healthy', 'desserts'];
    categories.forEach(category => {
      const matches = foodCards.filter(card => card.category === category);
      assert.ok(matches.length >= 2, `Expected at least 2 dishes for category "${category}", found ${matches.length}`);
    });
  });

  it('should filter cards when category is "all"', () => {
    const matches = foodCards.filter(() => true);
    assert.strictEqual(matches.length, foodCards.length);
  });

  it('should filter items by search keywords correctly', () => {
    function searchDishes(query, category = 'all') {
      const q = query.toLowerCase().trim();
      return foodCards.filter(card => {
        const matchesCat = category === 'all' || card.category === category;
        const matchesSearch = !q || card.name.toLowerCase().includes(q) || (card.descText && card.descText.toLowerCase().includes(q));
        return matchesCat && matchesSearch;
      });
    }

    // Empty search query returns all items
    assert.strictEqual(searchDishes('').length, foodCards.length);

    // Search for luxury ingredient 'truffle'
    const truffleMatches = searchDishes('truffle');
    assert.ok(truffleMatches.length >= 2, `Expected at least 2 truffle dishes, found ${truffleMatches.length}`);

    // Search for 'lobster'
    const lobsterMatches = searchDishes('lobster');
    assert.strictEqual(lobsterMatches.length, 1);
    assert.strictEqual(lobsterMatches[0].name, 'Maine Lobster & Burrata Flatbread');

    // Search with category constraint
    const burgerSearch = searchDishes('wagyu', 'burgers');
    assert.ok(burgerSearch.length >= 1, 'Expected at least 1 Wagyu burger');

    // Search nonsense returns zero items
    const noMatches = searchDishes('xyznonexistentdelicacy');
    assert.strictEqual(noMatches.length, 0);
  });
});

// =========================================================================
// TEST SUITE 3: Cart Calculation Logic
// =========================================================================
describe('Cart Calculations and Precision (app2.js)', () => {
  const DELIVERY_THRESHOLD = 50.00;
  const BASE_DELIVERY_FEE = 4.99;

  it('should calculate empty cart correctly', () => {
    const totals = calculateCartTotals([], DELIVERY_THRESHOLD, BASE_DELIVERY_FEE);
    assert.strictEqual(totals.subtotal, 0);
    assert.strictEqual(totals.deliveryFee, 0);
    assert.strictEqual(totals.total, 0);
    assert.strictEqual(totals.totalItemCount, 0);
  });

  it('should add delivery fee when subtotal is below $50 threshold', () => {
    const cart = [
      { id: '1', name: 'Classic Cheeseburger', price: 9.99, quantity: 1 }
    ];
    const totals = calculateCartTotals(cart, DELIVERY_THRESHOLD, BASE_DELIVERY_FEE);
    assert.strictEqual(totals.subtotal, 9.99);
    assert.strictEqual(totals.deliveryFee, 4.99);
    assert.strictEqual(totals.total, 14.98);
    assert.strictEqual(totals.totalItemCount, 1);
  });

  it('should provide complimentary delivery when subtotal meets or exceeds $50', () => {
    const cart = [
      { id: '14', name: 'Duck Confit & Foie Gras Burger', price: 29.00, quantity: 1 },
      { id: '10', name: 'Maine Lobster & Burrata Flatbread', price: 28.50, quantity: 1 }
    ];
    const totals = calculateCartTotals(cart, DELIVERY_THRESHOLD, BASE_DELIVERY_FEE);
    assert.strictEqual(totals.subtotal, 57.50);
    assert.strictEqual(totals.deliveryFee, 0.00);
    assert.strictEqual(totals.total, 57.50);
    assert.strictEqual(totals.totalItemCount, 2);
  });

  it('should handle exact threshold boundary at $50.00', () => {
    const cartExact = [
      { id: 'item1', name: 'Delicacy A', price: 25.00, quantity: 2 }
    ];
    const totalsExact = calculateCartTotals(cartExact, 50.00, 4.99);
    assert.strictEqual(totalsExact.subtotal, 50.00);
    assert.strictEqual(totalsExact.deliveryFee, 0.00);
    assert.strictEqual(totalsExact.total, 50.00);

    const cartBelow = [
      { id: 'item2', name: 'Delicacy B', price: 49.99, quantity: 1 }
    ];
    const totalsBelow = calculateCartTotals(cartBelow, 50.00, 4.99);
    assert.strictEqual(totalsBelow.subtotal, 49.99);
    assert.strictEqual(totalsBelow.deliveryFee, 4.99);
    assert.strictEqual(totalsBelow.total, 54.98);
  });

  it('should calculate cart with multiple quantities of luxury additions without float rounding errors', () => {
    const cart = [
      { id: '9', name: 'Truffle Wagyu Smash Burger', price: 24.99, quantity: 3 }, // 74.97
      { id: '13', name: 'Gold Leaf Madagascar Vanilla Bean Mousse', price: 15.99, quantity: 2 }, // 31.98
      { id: '12', name: 'Caviar & Citrus Salad', price: 21.50, quantity: 1 } // 21.50
    ];
    // Expected subtotal: 74.97 + 31.98 + 21.50 = 128.45
    const totals = calculateCartTotals(cart, 50.00, 4.99);
    assert.strictEqual(totals.subtotal, 128.45);
    assert.strictEqual(totals.deliveryFee, 0.00);
    assert.strictEqual(totals.total, 128.45);
    assert.strictEqual(totals.totalItemCount, 6);
  });

  it('should calculate entire catalog correctly if 1 of each item is added', () => {
    const cart = foodCards.map(c => ({
      id: c.id,
      name: c.name,
      price: parseFloat(c.price),
      quantity: 1
    }));

    const rawSum = foodCards.reduce((acc, c) => acc + parseFloat(c.price), 0);
    const expectedSubtotal = Number(rawSum.toFixed(2));

    const totals = calculateCartTotals(cart, 50.00, 4.99);
    assert.strictEqual(totals.subtotal, expectedSubtotal);
    assert.strictEqual(totals.deliveryFee, 0.00);
    assert.strictEqual(totals.total, expectedSubtotal);
    assert.strictEqual(totals.totalItemCount, foodCards.length);
  });
});

// =========================================================================
// TEST SUITE 4: Visual Design & Theme Elements (3D Images & Light Palette)
// =========================================================================
describe('Visual Design & Light Theme Elements (3D Images & Color Palette)', () => {
  it('should verify presence of 3D food images in all food cards in app.html', () => {
    assert.ok(foodCards.length > 0, 'Food catalog must not be empty');
    foodCards.forEach(card => {
      const hasImgTag = /<img[^>]+class="[^"]*food-(?:3d-)?img[^"]*"[^>]*>/i.test(card.rawHtml);
      const has3dIndicator = /3d/i.test(card.rawHtml);
      assert.ok(
        hasImgTag && has3dIndicator,
        `Card ${card.id} (${card.name}) must contain a 3D food <img> element with 3D attributes`
      );
      assert.ok(
        !card.rawHtml.includes('class="food-emoji"'),
        `Card ${card.id} (${card.name}) should not use legacy emoji spans`
      );
    });
  });

  it('should ensure the CSS file contains the required light color palette values (#FACFE9 and #EB4B76)', () => {
    const upperCss = cssContent.toUpperCase();
    assert.ok(
      upperCss.includes('#FACFE9'),
      'app1.css must contain the light color palette value #FACFE9'
    );
    assert.ok(
      upperCss.includes('#EB4B76'),
      'app1.css must contain the light color palette value #EB4B76'
    );
  });

  it('should style 3D food images in CSS with visual depth and modern card effects', () => {
    assert.ok(
      cssContent.includes('.food-3d-img') || cssContent.includes('.food-img'),
      'app1.css must define styling rules for food images'
    );
    assert.ok(
      cssContent.includes('filter') || cssContent.includes('transform') || cssContent.includes('box-shadow'),
      'app1.css should apply depth/shadow or transform effects for 3D visual aesthetic'
    );
  });
});

// =========================================================================
// Summary
// =========================================================================
console.log(`\n${CYAN}------------------------------------------------${RESET}`);
console.log(`Tests Execution: ${totalTests} total | ${GREEN}${passedTests} passed${RESET} | ${failedTests > 0 ? RED : GREEN}${failedTests} failed${RESET}`);
console.log(`${CYAN}------------------------------------------------${RESET}\n`);

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
