/* ============================================
   Diet2Microbe - Main JavaScript
   Handles: autocomplete, food list, charts
   ============================================ */

// ---- Mobile Navigation Toggle ----
function toggleMobileMenu() {
    var menu = document.getElementById('mobileMenu');
    if (menu) {
        menu.classList.toggle('show');
    }
}

// ---- Toast Notification ----
// Shows a small non-intrusive message that fades out automatically
function showToast(message, type) {
    // Remove any existing toast first
    var existing = document.getElementById('d2m-toast');
    if (existing) existing.remove();

    var toast = document.createElement('div');
    toast.id = 'd2m-toast';
    toast.className = 'toast toast-' + (type || 'info');
    toast.textContent = message;
    document.body.appendChild(toast);

    // Trigger fade in
    requestAnimationFrame(function () {
        toast.classList.add('toast-show');
    });

    // Auto dismiss after 2.5 seconds
    setTimeout(function () {
        toast.classList.remove('toast-show');
        setTimeout(function () { toast.remove(); }, 350);
    }, 2500);
}

// ---- Inline validation message below an input ----
function setFieldError(inputEl, message) {
    clearFieldError(inputEl);
    if (!message) return;
    var msg = document.createElement('div');
    msg.className = 'field-error';
    msg.textContent = message;
    inputEl.parentNode.appendChild(msg);
    inputEl.classList.add('input-invalid');
    // Shake the input
    inputEl.classList.add('shake');
    setTimeout(function () { inputEl.classList.remove('shake'); }, 500);
}

function clearFieldError(inputEl) {
    inputEl.classList.remove('input-invalid');
    var prev = inputEl.parentNode.querySelector('.field-error');
    if (prev) prev.remove();
}

// ---- Food Input Manager ----
var foodList = [];
var MAX_FOODS = 10;

document.addEventListener('DOMContentLoaded', function () {
    var foodSearchInput = document.getElementById('foodSearch');
    var portionInput = document.getElementById('portionInput');
    var addFoodBtn = document.getElementById('addFoodBtn');
    var foodListContainer = document.getElementById('foodListContainer');
    var foodCountBadge = document.getElementById('foodCount');
    var submitBtn = document.getElementById('submitDiet');
    var hiddenFoods = document.getElementById('hiddenFoods');
    var hiddenPortions = document.getElementById('hiddenPortions');
    var autocompleteDropdown = document.getElementById('autocompleteDropdown');

    if (!foodSearchInput) return;

    var currentFocus = -1;
    var selectedFood = null;
    var defaultPortion = 0;

    // Clear error on any typing
    foodSearchInput.addEventListener('input', function () {
        clearFieldError(foodSearchInput);
    });
    portionInput.addEventListener('input', function () {
        clearFieldError(portionInput);
    });

    // ---- Autocomplete ----
    foodSearchInput.addEventListener('input', async function () {
        var query = this.value.trim();
        closeDropdown();
        selectedFood = null;

        if (query.length < 1) return;

        try {
            var response = await fetch('/api/foods?q=' + encodeURIComponent(query));
            var matches = await response.json();

            if (matches.length === 0) return;

            autocompleteDropdown.classList.add('show');

            matches.forEach(function (item) {
                var div = document.createElement('div');
                div.className = 'autocomplete-item';
                div.innerHTML =
                    '<div class="food-name">' + item.name + '</div>' +
                    '<div class="food-meta">' + item.category + ' &middot; Default: ' + item.portion_g + 'g</div>';

                div.addEventListener('click', function () {
                    foodSearchInput.value = item.name;
                    selectedFood = item;
                    defaultPortion = item.portion_g;
                    portionInput.placeholder = 'Default: ' + item.portion_g + 'g';
                    clearFieldError(foodSearchInput);
                    closeDropdown();
                    portionInput.focus();
                });

                autocompleteDropdown.appendChild(div);
            });
        } catch (error) {
            console.error('Autocomplete error:', error);
        }
    });

    // ---- Keyboard navigation in dropdown ----
    foodSearchInput.addEventListener('keydown', function (e) {
        var items = autocompleteDropdown.getElementsByClassName('autocomplete-item');

        if (e.key === 'ArrowDown') {
            currentFocus++;
            highlightItem(items);
            e.preventDefault();
        } else if (e.key === 'ArrowUp') {
            currentFocus--;
            highlightItem(items);
            e.preventDefault();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (currentFocus > -1 && items[currentFocus]) {
                items[currentFocus].click();
            } else {
                addFoodToList();
            }
        }
    });

    portionInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            addFoodToList();
        }
    });

    function highlightItem(items) {
        if (!items || items.length === 0) return;
        removeHighlight(items);
        if (currentFocus >= items.length) currentFocus = 0;
        if (currentFocus < 0) currentFocus = items.length - 1;
        items[currentFocus].classList.add('active');
    }

    function removeHighlight(items) {
        for (var i = 0; i < items.length; i++) {
            items[i].classList.remove('active');
        }
    }

    function closeDropdown() {
        autocompleteDropdown.innerHTML = '';
        autocompleteDropdown.classList.remove('show');
        currentFocus = -1;
    }

    document.addEventListener('click', function (e) {
        if (e.target !== foodSearchInput) closeDropdown();
    });

    addFoodBtn.addEventListener('click', function () {
        addFoodToList();
    });

    // ---- Add Food with Validation ----
    function addFoodToList() {
        var foodName = foodSearchInput.value.trim();

        // Validation 1: empty name
        if (!foodName) {
            setFieldError(foodSearchInput, 'Please type a food name first.');
            foodSearchInput.focus();
            return;
        }

        // Validation 2: max food limit
        if (foodList.length >= MAX_FOODS) {
            showToast('You can add up to ' + MAX_FOODS + ' foods at a time.', 'warning');
            return;
        }

        // Validation 3: duplicate
        for (var i = 0; i < foodList.length; i++) {
            if (foodList[i].name.toLowerCase() === foodName.toLowerCase()) {
                showToast('\u201c' + foodName + '\u201d is already in your list.', 'warning');
                foodSearchInput.select();
                return;
            }
        }

        // Validation 4: portion must be positive if entered
        var portionVal = portionInput.value.trim();
        if (portionVal !== '' && (isNaN(portionVal) || parseFloat(portionVal) <= 0)) {
            setFieldError(portionInput, 'Enter a valid amount (e.g. 150).');
            portionInput.focus();
            return;
        }

        // Warn if food not selected from autocomplete (free-typed)
        var wasRecognised = !!selectedFood;

        var portion = portionVal !== '' ? parseFloat(portionVal) : (defaultPortion || 100);

        foodList.push({ name: foodName, portion: portion });

        // Reset inputs
        foodSearchInput.value = '';
        portionInput.value = '';
        portionInput.placeholder = 'e.g. 150';
        selectedFood = null;
        defaultPortion = 0;
        clearFieldError(foodSearchInput);
        clearFieldError(portionInput);
        foodSearchInput.focus();

        // Feedback
        if (!wasRecognised) {
            showToast('\u201c' + foodName + '\u201d added \u2014 spelling must match our food list.', 'warning');
        } else {
            showToast('\u201c' + foodName + '\u201d added!', 'success');
        }

        renderFoodList();

        // Flash the newly added item
        var items = foodListContainer.querySelectorAll('.food-item');
        if (items.length > 0) {
            var last = items[items.length - 1];
            last.classList.add('food-item-new');
            setTimeout(function () { last.classList.remove('food-item-new'); }, 600);
        }
    }

    // ---- Render Food List ----
    function renderFoodList() {
        foodListContainer.innerHTML = '';
        var count = foodList.length;
        foodCountBadge.textContent = count + ' food' + (count !== 1 ? 's' : '');

        if (count === 0) {
            foodListContainer.innerHTML = '<div class="food-list-empty">No foods added yet. Search and add foods above.</div>';
            submitBtn.disabled = true;
            return;
        }

        submitBtn.disabled = false;

        // Show progress bar when close to limit
        if (count >= MAX_FOODS - 2) {
            var warn = document.createElement('div');
            warn.className = 'food-limit-warn';
            warn.textContent = count + ' / ' + MAX_FOODS + ' foods added' + (count >= MAX_FOODS ? ' \u2014 limit reached' : '');
            foodListContainer.appendChild(warn);
        }

        foodList.forEach(function (food, index) {
            var div = document.createElement('div');
            div.className = 'food-item';
            div.innerHTML =
                '<div class="food-item-info">' +
                '<span class="food-item-name">' + food.name + '</span>' +
                '<span class="food-item-portion">' + food.portion + 'g</span>' +
                '</div>' +
                '<button class="food-item-remove" data-index="' + index + '" title="Remove this food" aria-label="Remove ' + food.name + '">&times;</button>';

            div.querySelector('.food-item-remove').addEventListener('click', function () {
                var removedName = foodList[index].name;
                foodList.splice(index, 1);
                renderFoodList();
                showToast('\u201c' + removedName + '\u201d removed.', 'info');
            });

            foodListContainer.appendChild(div);
        });

        var foodNames = foodList.map(function (f) { return f.name; });
        var portions = foodList.map(function (f) { return f.portion; });
        hiddenFoods.value = foodNames.join(',');
        hiddenPortions.value = portions.join(',');
    }

    // ---- Loading state on submit ----
    submitBtn.addEventListener('click', function () {
        if (foodList.length === 0) return;
        submitBtn.disabled = true;
        submitBtn.classList.add('loading');
        submitBtn.textContent = 'Checking\u2026';
        document.getElementById('dietForm').submit();
    });

    renderFoodList();
});


// ---- Feature Importance Chart (Results Page) ----
function renderFeatureChart(labels, values) {
    var ctx = document.getElementById('featureChart');
    if (!ctx) return;

    var colors = values.map(function (v) {
        return v >= 0 ? '#059669' : '#DC2626';
    });

    var borderColors = values.map(function (v) {
        return v >= 0 ? '#047857' : '#B91C1C';
    });

    var cleanLabels = labels.map(function (label) {
        return label
            .replace(/_/g, ' ')
            .replace(/\b\w/g, function (l) { return l.toUpperCase(); });
    });

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: cleanLabels,
            datasets: [{
                label: 'Contribution Score',
                data: values,
                backgroundColor: colors,
                borderColor: borderColors,
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            var val = context.parsed.x;
                            var direction = val >= 0 ? 'Helps gut' : 'Hurts gut';
                            return direction + ': ' + val.toFixed(4);
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Effect on gut bacteria',
                        font: { size: 12, weight: '600' },
                        color: '#64748B'
                    },
                    grid: { color: '#E2E8F0' }
                },
                y: {
                    grid: { display: false },
                    ticks: { font: { size: 12, weight: '500' } }
                }
            }
        }
    });
}


// ---- Food Input Manager ----
// This manages the food list for the diet input form

var foodList = [];  // Array to store added foods

// Initialize the food input system when page loads
document.addEventListener('DOMContentLoaded', function () {
    var foodSearchInput = document.getElementById('foodSearch');
    var portionInput = document.getElementById('portionInput');
    var addFoodBtn = document.getElementById('addFoodBtn');
    var foodListContainer = document.getElementById('foodListContainer');
    var foodCountBadge = document.getElementById('foodCount');
    var submitBtn = document.getElementById('submitDiet');
    var hiddenFoods = document.getElementById('hiddenFoods');
    var hiddenPortions = document.getElementById('hiddenPortions');
    var autocompleteDropdown = document.getElementById('autocompleteDropdown');

    // Only run on pages with the food input form
    if (!foodSearchInput) return;

    var currentFocus = -1;
    var selectedFood = null;  // Store the currently selected food from autocomplete
    var defaultPortion = 0;

    // ---- Autocomplete: Fetch food suggestions ----
    foodSearchInput.addEventListener('input', async function () {
        var query = this.value.trim();
        closeDropdown();
        selectedFood = null;

        if (query.length < 1) return;

        try {
            var response = await fetch('/api/foods?q=' + encodeURIComponent(query));
            var matches = await response.json();

            if (matches.length === 0) return;

            autocompleteDropdown.classList.add('show');

            matches.forEach(function (item, index) {
                var div = document.createElement('div');
                div.className = 'autocomplete-item';
                div.innerHTML =
                    '<div class="food-name">' + item.name + '</div>' +
                    '<div class="food-meta">' + item.category + ' &middot; Default: ' + item.portion_g + 'g</div>';

                div.addEventListener('click', function () {
                    foodSearchInput.value = item.name;
                    selectedFood = item;
                    defaultPortion = item.portion_g;
                    portionInput.placeholder = 'Default: ' + item.portion_g + 'g';
                    closeDropdown();
                    portionInput.focus();
                });

                autocompleteDropdown.appendChild(div);
            });
        } catch (error) {
            console.error('Autocomplete error:', error);
        }
    });

    // ---- Keyboard navigation in dropdown ----
    foodSearchInput.addEventListener('keydown', function (e) {
        var items = autocompleteDropdown.getElementsByClassName('autocomplete-item');

        if (e.key === 'ArrowDown') {
            currentFocus++;
            highlightItem(items);
            e.preventDefault();
        } else if (e.key === 'ArrowUp') {
            currentFocus--;
            highlightItem(items);
            e.preventDefault();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (currentFocus > -1 && items[currentFocus]) {
                items[currentFocus].click();
            } else if (selectedFood) {
                addFoodToList();
            }
        }
    });

    function highlightItem(items) {
        if (!items || items.length === 0) return;
        removeHighlight(items);
        if (currentFocus >= items.length) currentFocus = 0;
        if (currentFocus < 0) currentFocus = items.length - 1;
        items[currentFocus].classList.add('active');
    }

    function removeHighlight(items) {
        for (var i = 0; i < items.length; i++) {
            items[i].classList.remove('active');
        }
    }

    function closeDropdown() {
        autocompleteDropdown.innerHTML = '';
        autocompleteDropdown.classList.remove('show');
        currentFocus = -1;
    }

    // Close dropdown when clicking outside
    document.addEventListener('click', function (e) {
        if (e.target !== foodSearchInput) {
            closeDropdown();
        }
    });

    // ---- Add Food Button Click ----
    addFoodBtn.addEventListener('click', function () {
        addFoodToList();
    });

    // Also add food when pressing Enter on portion input
    portionInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            addFoodToList();
        }
    });

    function addFoodToList() {
        var foodName = foodSearchInput.value.trim();
        if (!foodName) return;

        // Check if food is already added
        for (var i = 0; i < foodList.length; i++) {
            if (foodList[i].name === foodName) {
                alert('This food is already in your list!');
                return;
            }
        }

        var portion = portionInput.value.trim();
        if (!portion && defaultPortion) {
            portion = defaultPortion;
        }
        if (!portion) {
            portion = 100;  // fallback default
        }

        foodList.push({
            name: foodName,
            portion: parseFloat(portion)
        });

        // Reset inputs
        foodSearchInput.value = '';
        portionInput.value = '';
        portionInput.placeholder = 'Grams (optional)';
        selectedFood = null;
        defaultPortion = 0;
        foodSearchInput.focus();

        renderFoodList();
    }

    // ---- Render the food list in the UI ----
    function renderFoodList() {
        foodListContainer.innerHTML = '';
        foodCountBadge.textContent = foodList.length + ' food' + (foodList.length !== 1 ? 's' : '');

        if (foodList.length === 0) {
            foodListContainer.innerHTML = '<div class="food-list-empty">No foods added yet. Search and add foods above.</div>';
            submitBtn.disabled = true;
            return;
        }

        submitBtn.disabled = false;

        foodList.forEach(function (food, index) {
            var div = document.createElement('div');
            div.className = 'food-item';
            div.innerHTML =
                '<div class="food-item-info">' +
                '<span class="food-item-name">' + food.name + '</span>' +
                '<span class="food-item-portion">' + food.portion + 'g</span>' +
                '</div>' +
                '<button class="food-item-remove" data-index="' + index + '" title="Remove">&times;</button>';

            div.querySelector('.food-item-remove').addEventListener('click', function () {
                foodList.splice(index, 1);
                renderFoodList();
            });

            foodListContainer.appendChild(div);
        });

        // Update hidden form fields
        var foodNames = foodList.map(function (f) { return f.name; });
        var portions = foodList.map(function (f) { return f.portion; });
        hiddenFoods.value = foodNames.join(',');
        hiddenPortions.value = portions.join(',');
    }

    // Initial render
    renderFoodList();
});


// ---- Feature Importance Chart (Results Page) ----
// This function is called from the results template

function renderFeatureChart(labels, values) {
    var ctx = document.getElementById('featureChart');
    if (!ctx) return;

    // Determine bar colors based on positive/negative values
    var colors = values.map(function (v) {
        return v >= 0 ? '#059669' : '#DC2626';
    });

    var borderColors = values.map(function (v) {
        return v >= 0 ? '#047857' : '#B91C1C';
    });

    // Clean up labels for display
    var cleanLabels = labels.map(function (label) {
        return label
            .replace(/_/g, ' ')
            .replace(/\b\w/g, function (l) { return l.toUpperCase(); });
    });

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: cleanLabels,
            datasets: [{
                label: 'Contribution Score',
                data: values,
                backgroundColor: colors,
                borderColor: borderColors,
                borderWidth: 1,
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'y',
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            var val = context.parsed.x;
                            var direction = val >= 0 ? 'Supports' : 'Suppresses';
                            return direction + ': ' + val.toFixed(4);
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Contribution to Prediction',
                        font: { size: 12, weight: '600' },
                        color: '#64748B'
                    },
                    grid: {
                        color: '#E2E8F0'
                    }
                },
                y: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        font: { size: 12, weight: '500' }
                    }
                }
            }
        }
    });
}
