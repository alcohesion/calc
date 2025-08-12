class LandlordPricingCalculator {
  constructor() {
    // Advanced mathematical constants for sophisticated pricing model
    this.baseMultiplier = 0.15;        // Base percentage of unit value
    this.economyConstant = 25;         // Economy of scale constant
    this.complexityFactor = 1.2;       // Management complexity factor
    this.vacancyPenalty = 20;          // Fixed vacancy penalty
    this.minServiceFee = 0.5;          // Minimum service fee per unit
    this.maxServiceFee = 8.0;          // Maximum service fee per unit
    this.occupancyBonus = 0.95;        // Discount factor for high occupancy
    this.initializeEventListeners();
    this.updateExampleValues();
  }

  initializeEventListeners() {
    // Price input listeners
    const priceInputs = document.querySelectorAll('.price-input input');
    priceInputs.forEach(input => {
      input.addEventListener('input', () => this.updateExampleValues());
    });

    // Calculate button
    document.getElementById('calculate-btn').addEventListener('click', () => this.calculate());

    // Unit input listeners for validation
    const unitInputs = document.querySelectorAll('.unit-type input');
    unitInputs.forEach(input => {
      input.addEventListener('input', () => this.validateInputs(input));
    });

    // Load example buttons
    const exampleButtons = document.querySelectorAll('.load-example');
    exampleButtons.forEach(button => {
      button.addEventListener('click', (e) => {
        const exampleNumber = e.target.getAttribute('data-example');
        this.loadExample(exampleNumber);
      });
    });
  }

  validateInputs(input) {
    const unitType = input.id.replace('-total', '').replace('-occupied', '');
    const totalInput = document.getElementById(`${unitType}-total`);
    const occupiedInput = document.getElementById(`${unitType}-occupied`);

    const total = parseInt(totalInput.value) || 0;
    const occupied = parseInt(occupiedInput.value) || 0;

    if (occupied > total) {
      occupiedInput.value = total;
    }

    occupiedInput.max = total;
  }

  getBasePrices() {
    return {
      'single-room': parseFloat(document.getElementById('single-room-price').value) || 100,
      'bedsitter': parseFloat(document.getElementById('bedsitter-price').value) || 200,
      'studio': parseFloat(document.getElementById('studio-price').value) || 200,
      'one-bedroom': parseFloat(document.getElementById('one-bedroom-price').value) || 300,
      'two-bedroom': parseFloat(document.getElementById('two-bedroom-price').value) || 500,
      'three-bedroom': parseFloat(document.getElementById('three-bedroom-price').value) || 700
    };
  }

  getVacantBaseFees() {
    // Separate base fees for vacant units (20-100 KES range)
    return {
      'single-room': 20,      // Lowest tier
      'bedsitter': 30,        // Low tier
      'studio': 35,           // Low-medium tier
      'one-bedroom': 50,      // Medium tier
      'two-bedroom': 75,      // High tier
      'three-bedroom': 100    // Highest tier
    };
  }

  getPortfolioData() {
    const unitTypes = ['single-room', 'bedsitter', 'studio', 'one-bedroom', 'two-bedroom', 'three-bedroom'];
    const portfolio = {};

    unitTypes.forEach(type => {
      const total = parseInt(document.getElementById(`${type}-total`).value) || 0;
      const occupied = parseInt(document.getElementById(`${type}-occupied`).value) || 0;
      const vacant = total - occupied;

      portfolio[type] = {
        total: total,
        occupied: occupied,
        vacant: vacant
      };
    });

    return portfolio;
  }

  /**
   * Advanced Mathematical Pricing Model for Occupied Units
   * Uses exponential decay with logarithmic scaling and occupancy optimization
   */
  calculateOccupiedPricing(basePrice, totalUnits, occupiedUnits) {
    if (totalUnits === 0) return basePrice;

    const occupancyRate = occupiedUnits / totalUnits;

    // 1. Base service fee using square root scaling for diminishing complexity
    const baseServiceFee = this.baseMultiplier * Math.sqrt(basePrice) * this.complexityFactor;

    // 2. Economy of scale using exponential decay
    const economyDiscount = this.economyConstant * Math.exp(-totalUnits / 30);

    // 3. Portfolio efficiency using natural logarithm
    const portfolioEfficiency = Math.max(0.1, 1 - (Math.log(totalUnits + 1) / Math.log(100)));

    // 4. Occupancy optimization bonus
    const occupancyMultiplier = Math.pow(occupancyRate, 2) * this.occupancyBonus + (1 - this.occupancyBonus);

    // Calculate dynamic service fee
    let serviceFee = baseServiceFee + economyDiscount;
    serviceFee *= portfolioEfficiency;
    serviceFee *= occupancyMultiplier;

    // Apply bounds
    serviceFee = Math.max(this.minServiceFee, Math.min(this.maxServiceFee, serviceFee));

    return Math.round((basePrice + serviceFee) * 100) / 100;
  }

  /**
   * Simplified Pricing Model for Vacant Units
   * Uses fixed base fees (20-100 KES) with minimal scaling
   */
  calculateVacantPricing(unitType, totalUnits, occupiedUnits) {
    const vacantBaseFees = this.getVacantBaseFees();
    const vacantBasePrice = vacantBaseFees[unitType];

    if (totalUnits === 0) return vacantBasePrice;

    // Simple scaling for vacant units - much less than occupied units
    const scalingFactor = Math.max(0.1, 1 - (Math.log(totalUnits + 1) / Math.log(200)));
    const economyDiscount = 5 * Math.exp(-totalUnits / 50); // Smaller economy discount

    let serviceFee = economyDiscount * scalingFactor;
    serviceFee = Math.max(0, Math.min(5, serviceFee)); // Cap at 5 KES max

    return Math.round((vacantBasePrice + serviceFee) * 100) / 100;
  }

  // Legacy method for backward compatibility - now uses new pricing models
  calculateAdvancedPricing(basePrice, totalUnits, occupiedUnits, isVacant = false, unitType = null) {
    if (isVacant && unitType) {
      return this.calculateVacantPricing(unitType, totalUnits, occupiedUnits);
    } else {
      return this.calculateOccupiedPricing(basePrice, totalUnits, occupiedUnits);
    }
  }  // Legacy method for backward compatibility - now uses advanced pricing
  calculateScalingFee(totalUnits) {
    // This method is kept for compatibility but uses simplified version
    const averageBasePrice = 300; // Average base price for scaling calculation
    const occupiedUnits = Math.floor(totalUnits * 0.85); // Assume 85% occupancy
    const totalPrice = this.calculateAdvancedPricing(averageBasePrice, totalUnits, occupiedUnits, false);
    return Math.max(0.2, totalPrice - averageBasePrice);
  }

  calculate() {
    const basePrices = this.getBasePrices();
    const portfolio = this.getPortfolioData();

    // Calculate total units and occupancy
    const totalUnits = Object.values(portfolio).reduce((sum, data) => sum + data.total, 0);
    const totalOccupied = Object.values(portfolio).reduce((sum, data) => sum + data.occupied, 0);

    if (totalUnits === 0) {
      alert('Please enter at least one unit in your portfolio.');
      return;
    }

    // Calculate breakdown using advanced pricing model
    const breakdown = {};
    let grandTotal = 0;
    let totalVacant = 0;
    let avgScalingFee = 0;
    let scalingFeeCount = 0;

    Object.keys(portfolio).forEach(unitType => {
      const data = portfolio[unitType];
      const basePrice = basePrices[unitType];

      if (data.total > 0) {
        // Calculate prices using new pricing models
        const occupiedPrice = this.calculateOccupiedPricing(basePrice, totalUnits, totalOccupied);
        const vacantPrice = this.calculateVacantPricing(unitType, totalUnits, totalOccupied);

        const occupiedTotal = occupiedPrice * data.occupied;
        const vacantTotal = vacantPrice * data.vacant;

        // Track average scaling fee for display (occupied units only)
        if (data.occupied > 0) {
          avgScalingFee += (occupiedPrice - basePrice) * data.occupied;
          scalingFeeCount += data.occupied;
        }

        breakdown[unitType] = {
          occupied: {
            count: data.occupied,
            feePerUnit: occupiedPrice,
            total: occupiedTotal
          },
          vacant: {
            count: data.vacant,
            feePerUnit: vacantPrice,
            total: vacantTotal
          },
          unitTotal: occupiedTotal + vacantTotal
        };

        grandTotal += occupiedTotal + vacantTotal;
        totalVacant += data.vacant;
      }
    }); const averageScalingFee = scalingFeeCount > 0 ? avgScalingFee / scalingFeeCount : 0;
    this.displayResults(totalUnits, averageScalingFee, totalVacant, breakdown, grandTotal);
  }

  displayResults(totalUnits, scalingFee, totalVacant, breakdown, grandTotal) {
    // Update summary
    document.getElementById('total-units').textContent = totalUnits;
    document.getElementById('scaling-fee').textContent = `KES ${scalingFee.toFixed(2)}`;
    document.getElementById('total-vacant').textContent = totalVacant;

    // Update breakdown
    const breakdownDiv = document.getElementById('breakdown');
    breakdownDiv.innerHTML = '';

    Object.keys(breakdown).forEach(unitType => {
      const data = breakdown[unitType];
      const categoryDiv = document.createElement('div');
      categoryDiv.className = 'breakdown-category';

      const unitTypeName = this.formatUnitTypeName(unitType);
      categoryDiv.innerHTML = `
                <h4>${unitTypeName}</h4>
                ${data.occupied.count > 0 ? `
                    <div class="breakdown-item">
                        <span>${unitTypeName} (occupied) × ${data.occupied.count}:</span>
                        <span>KES ${data.occupied.total.toFixed(2)}</span>
                    </div>
                ` : ''}
                ${data.vacant.count > 0 ? `
                    <div class="breakdown-item">
                        <span>${unitTypeName} (vacant) × ${data.vacant.count}:</span>
                        <span>KES ${data.vacant.total.toFixed(2)}</span>
                    </div>
                ` : ''}
            `;

      breakdownDiv.appendChild(categoryDiv);
    });

    // Update grand total
    document.getElementById('grand-total').textContent = `KES ${grandTotal.toFixed(2)}`;

    // Show results
    document.getElementById('results').style.display = 'block';
    document.getElementById('results').scrollIntoView({ behavior: 'smooth' });
  }

  formatUnitTypeName(unitType) {
    const names = {
      'single-room': 'Single Room',
      'bedsitter': 'Bedsitter',
      'studio': 'Studio',
      'one-bedroom': 'One Bedroom',
      'two-bedroom': 'Two Bedroom',
      'three-bedroom': 'Three Bedroom+'
    };
    return names[unitType] || unitType;
  }

  loadExample(exampleNumber) {
    // Clear all inputs first
    const unitTypes = ['single-room', 'bedsitter', 'studio', 'one-bedroom', 'two-bedroom', 'three-bedroom'];
    unitTypes.forEach(type => {
      document.getElementById(`${type}-total`).value = 0;
      document.getElementById(`${type}-occupied`).value = 0;
    });

    const examples = {
      1: {
        'single-room': { total: 3, occupied: 2 },
        'bedsitter': { total: 2, occupied: 1 }
      },
      2: {
        'one-bedroom': { total: 4, occupied: 3 },
        'two-bedroom': { total: 6, occupied: 5 },
        'studio': { total: 2, occupied: 2 }
      },
      3: {
        'single-room': { total: 8, occupied: 6 },
        'bedsitter': { total: 10, occupied: 8 },
        'one-bedroom': { total: 5, occupied: 4 },
        'three-bedroom': { total: 2, occupied: 2 }
      },
      4: {
        'studio': { total: 2, occupied: 2 },
        'one-bedroom': { total: 4, occupied: 3 },
        'two-bedroom': { total: 8, occupied: 6 },
        'three-bedroom': { total: 4, occupied: 3 }
      },
      5: {
        'single-room': { total: 15, occupied: 12 },
        'bedsitter': { total: 12, occupied: 10 },
        'one-bedroom': { total: 8, occupied: 7 },
        'two-bedroom': { total: 3, occupied: 2 },
        'three-bedroom': { total: 2, occupied: 2 }
      }
    };

    const example = examples[exampleNumber];
    if (example) {
      Object.keys(example).forEach(unitType => {
        document.getElementById(`${unitType}-total`).value = example[unitType].total;
        document.getElementById(`${unitType}-occupied`).value = example[unitType].occupied;
      });

      // Automatically calculate
      this.calculate();
    }
  }

  updateExampleValues() {
    const basePrices = this.getBasePrices();
    const examples = [
      { // Example 1
        portfolio: {
          'single-room': { total: 3, occupied: 2, vacant: 1 },
          'bedsitter': { total: 2, occupied: 1, vacant: 1 }
        },
        totalUnits: 5
      },
      { // Example 2
        portfolio: {
          'one-bedroom': { total: 4, occupied: 3, vacant: 1 },
          'two-bedroom': { total: 6, occupied: 5, vacant: 1 },
          'studio': { total: 2, occupied: 2, vacant: 0 }
        },
        totalUnits: 12
      },
      { // Example 3
        portfolio: {
          'single-room': { total: 8, occupied: 6, vacant: 2 },
          'bedsitter': { total: 10, occupied: 8, vacant: 2 },
          'one-bedroom': { total: 5, occupied: 4, vacant: 1 },
          'three-bedroom': { total: 2, occupied: 2, vacant: 0 }
        },
        totalUnits: 25
      },
      { // Example 4
        portfolio: {
          'studio': { total: 2, occupied: 2, vacant: 0 },
          'one-bedroom': { total: 4, occupied: 3, vacant: 1 },
          'two-bedroom': { total: 8, occupied: 6, vacant: 2 },
          'three-bedroom': { total: 4, occupied: 3, vacant: 1 }
        },
        totalUnits: 18
      },
      { // Example 5
        portfolio: {
          'single-room': { total: 15, occupied: 12, vacant: 3 },
          'bedsitter': { total: 12, occupied: 10, vacant: 2 },
          'one-bedroom': { total: 8, occupied: 7, vacant: 1 },
          'two-bedroom': { total: 3, occupied: 2, vacant: 1 },
          'three-bedroom': { total: 2, occupied: 2, vacant: 0 }
        },
        totalUnits: 40
      }
    ];

    examples.forEach((example, index) => {
      const totalOccupied = Object.values(example.portfolio).reduce((sum, data) => sum + data.occupied, 0);
      let grandTotal = 0;
      let avgScalingFee = 0;
      let scalingFeeCount = 0;

      const exampleCard = document.querySelectorAll('.example-card')[index];
      const breakdownItems = exampleCard.querySelectorAll('.breakdown-item');
      let itemIndex = 0;

      Object.keys(example.portfolio).forEach(unitType => {
        const data = example.portfolio[unitType];
        const basePrice = basePrices[unitType];

        if (data.occupied > 0) {
          const occupiedPrice = this.calculateOccupiedPricing(basePrice, example.totalUnits, totalOccupied);
          const occupiedTotal = occupiedPrice * data.occupied;
          grandTotal += occupiedTotal;

          avgScalingFee += (occupiedPrice - basePrice) * data.occupied;
          scalingFeeCount += data.occupied;

          if (breakdownItems[itemIndex]) {
            const spans = breakdownItems[itemIndex].querySelectorAll('span');
            if (spans.length >= 2) {
              spans[1].textContent = `KES ${occupiedTotal.toFixed(2)}`;
            }
            itemIndex++;
          }
        }

        if (data.vacant > 0) {
          const vacantPrice = this.calculateVacantPricing(unitType, example.totalUnits, totalOccupied);
          const vacantTotal = vacantPrice * data.vacant;
          grandTotal += vacantTotal; if (breakdownItems[itemIndex]) {
            const spans = breakdownItems[itemIndex].querySelectorAll('span');
            if (spans.length >= 2) {
              spans[1].textContent = `KES ${vacantTotal.toFixed(2)}`;
            }
            itemIndex++;
          }
        }
      });

      const averageScalingFee = scalingFeeCount > 0 ? avgScalingFee / scalingFeeCount : 0;

      // Update scaling fee
      const scalingFeeElement = exampleCard.querySelector('.example-details p strong');
      if (scalingFeeElement && scalingFeeElement.parentNode) {
        scalingFeeElement.parentNode.innerHTML = `<strong>Avg Service Fee:</strong> KES ${averageScalingFee.toFixed(2)} per unit`;
      }

      // Update total
      const totalElement = exampleCard.querySelector('.example-total strong');
      if (totalElement) {
        totalElement.textContent = `Total: KES ${grandTotal.toFixed(2)}`;
      }
    });
  }
}

// Initialize calculator when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new LandlordPricingCalculator();
});
