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
    // Base fee input listener
    const baseFeeInput = document.getElementById('base-fee');
    if (baseFeeInput) {
      baseFeeInput.addEventListener('input', () => this.updateExampleValues());
    }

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

  getBaseFee() {
    return parseFloat(document.getElementById('base-fee').value) || 65;
  }

  getRoomMultipliers() {
    // Reasonable room type multipliers - much smaller differences
    return {
      'single-room': 1.0,      // Base multiplier
      'bedsitter': 1.1,        // 10% more complex
      'studio': 1.15,          // 15% more complex  
      'one-bedroom': 1.2,      // 20% more complex
      'two-bedroom': 1.3,      // 30% more complex
      'three-bedroom': 1.4     // 40% more complex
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
   * Universal Regression Formula for All Units
   * Formula: Fee = BasePrice × RoomMultiplier × ScalingFactor × OccupancyFactor × ComplexityFactor
   * Uses continuous mathematical functions - no hardcoded bands
   */
  calculateOccupiedPricing(unitType, totalUnits, occupiedUnits) {
    if (occupiedUnits === 0) return 0;

    // Get the universal base fee from the form
    const baseFee = this.getBaseFee();

    // Get the room multiplier for this unit type
    const roomMultipliers = this.getRoomMultipliers();
    const roomMultiplier = roomMultipliers[unitType] || 1.0;

    // Hybrid scaling with very slight room-type adjustments: Balance occupied units (management complexity) with total units (portfolio scale)
    // Base: 0.7 occupied, 0.3 total - with tiny room-type variations
    let occupiedWeight = 0.7;
    let totalWeight = 0.3;

    // Very small adjustments based on room type (±0.05 max to avoid price spikes)
    switch (unitType) {
      case 'single-room':
        occupiedWeight = 0.72; totalWeight = 0.28; break;  // Slightly more management focused
      case 'bedsitter':
        occupiedWeight = 0.71; totalWeight = 0.29; break;  // Slightly more management focused
      case 'studio':
        occupiedWeight = 0.70; totalWeight = 0.30; break;  // Balanced (default)
      case 'one-bedroom':
        occupiedWeight = 0.69; totalWeight = 0.31; break;  // Slightly more scale benefit
      case 'two-bedroom':
        occupiedWeight = 0.68; totalWeight = 0.32; break;  // Slightly more scale benefit
      case 'three-bedroom':
        occupiedWeight = 0.67; totalWeight = 0.33; break;  // Most scale benefit
    }

    // Formula: EffectiveUnits = occupiedUnits × roomSpecificWeight + totalUnits × roomSpecificWeight
    const effectiveUnits = occupiedUnits * occupiedWeight + totalUnits * totalWeight;

    // Formula: ScalingFactor = A × e^(-effectiveUnits/B) + C × e^(-effectiveUnits/D) + E
    const A = 3.6;   // Increased from 3.2
    const B = 25;    // Much gentler exponential decay rate
    const C = 0.7;   // Increased from 0.6
    const D = 80;    // Very gentle long-term decay rate
    const E = 0.25;  // Increased from 0.2

    const fastDecay = A * Math.exp(-effectiveUnits / B);
    const slowDecay = C * Math.exp(-effectiveUnits / D);

    const scalingFactor = fastDecay + slowDecay + E;    // Occupancy ratio factor - rewards high occupancy  
    // Formula: OccupancyFactor = 0.85 + (occupancyRatio × 0.25)
    const occupancyRatio = totalUnits > 0 ? occupiedUnits / totalUnits : 1.0;
    const occupancyFactor = 0.85 + (occupancyRatio * 0.25);

    // Simplified complexity adjustment - less aggressive reduction
    // Formula: ComplexityFactor = 1 - (ln(occupiedUnits + 1) / 30)
    const complexityFactor = Math.max(0.7, 1 - (Math.log(occupiedUnits + 1) / 30));

    const finalFee = baseFee * roomMultiplier * scalingFactor * occupancyFactor * complexityFactor;

    return Math.round(finalFee * 100) / 100;
  }    /**
   * Simplified Formula for Vacant Units - Set to Zero
   * Only occupied units are charged, vacant units are free
   */
  calculateVacantPricing(unitType, totalUnits, occupiedUnits) {
    return 0; // No charges for vacant units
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
    const portfolio = this.getPortfolioData();

    // Calculate total units and occupancy
    const totalUnits = Object.values(portfolio).reduce((sum, data) => sum + data.total, 0);
    const totalOccupied = Object.values(portfolio).reduce((sum, data) => sum + data.occupied, 0);

    if (totalUnits === 0) {
      alert('Please enter at least one unit in your portfolio.');
      return;
    }

    // Calculate breakdown using reasonable pricing model
    const breakdown = {};
    let grandTotal = 0;
    let totalVacant = 0;
    let avgManagementFee = 0;
    let managementFeeCount = 0;

    Object.keys(portfolio).forEach(unitType => {
      const data = portfolio[unitType];

      if (data.total > 0) {
        // Hybrid approach: Use unit type data but apply portfolio scale ratio
        // Calculate portfolio scale factor to moderate pricing
        const portfolioScaleRatio = Math.min(1.0, Math.sqrt(totalUnits / data.total));

        // Blend individual unit calculation with portfolio benefits
        // Use 60% individual calculation + 40% portfolio scale benefits
        const individualTotal = data.total;
        const individualOccupied = data.occupied;
        const blendedTotal = (individualTotal * 0.6) + (totalUnits * portfolioScaleRatio * 0.4);
        const blendedOccupied = (individualOccupied * 0.6) + (totalOccupied * portfolioScaleRatio * 0.4);

        const occupiedFee = this.calculateOccupiedPricing(unitType, blendedTotal, blendedOccupied);
        const vacantPrice = this.calculateVacantPricing(unitType, blendedTotal, blendedOccupied);

        const occupiedTotal = occupiedFee * data.occupied;
        const vacantTotal = vacantPrice * data.vacant;

        // Track average management fee for display (occupied units only)
        if (data.occupied > 0) {
          avgManagementFee += occupiedFee * data.occupied;
          managementFeeCount += data.occupied;
        }

        breakdown[unitType] = {
          occupied: {
            count: data.occupied,
            feePerUnit: occupiedFee,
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
    }); const averageManagementFee = managementFeeCount > 0 ? avgManagementFee / managementFeeCount : 0;
    this.displayResults(totalUnits, averageManagementFee, totalVacant, breakdown, grandTotal);
  }

  displayResults(totalUnits, managementFee, totalVacant, breakdown, grandTotal) {
    // Calculate total occupied units
    const totalOccupied = Object.values(breakdown).reduce((sum, data) => sum + data.occupied.count, 0);

    // Update summary
    document.getElementById('total-units').textContent = totalUnits;
    document.getElementById('total-occupied').textContent = totalOccupied;
    document.getElementById('total-vacant').textContent = totalVacant;

    // Update per-unit fees breakdown
    const perUnitFeesDiv = document.getElementById('per-unit-fees');
    perUnitFeesDiv.innerHTML = '<h4>Unit Charges by Type:</h4>';

    Object.keys(breakdown).forEach(unitType => {
      const data = breakdown[unitType];
      if (data.occupied.count > 0) {
        const unitTypeName = this.formatUnitTypeName(unitType);
        const feePerUnit = data.occupied.feePerUnit;

        const feeItem = document.createElement('div');
        feeItem.className = 'per-unit-fee-item';
        feeItem.innerHTML = `
          <span class="unit-type">${unitTypeName} unit charge:</span>
          <span class="fee-amount">KES ${feePerUnit.toFixed(2)}</span>
        `;
        perUnitFeesDiv.appendChild(feeItem);
      }
    });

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
                    <div class="breakdown-item vacant">
                        <span>${unitTypeName} (vacant) × ${data.vacant.count}:</span>
                        <span>KES 0.00 (FREE)</span>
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
      let avgManagementFee = 0;
      let managementFeeCount = 0;

      const exampleCard = document.querySelectorAll('.example-card')[index];
      const breakdownItems = exampleCard.querySelectorAll('.breakdown-item');
      let itemIndex = 0;

      Object.keys(example.portfolio).forEach(unitType => {
        const data = example.portfolio[unitType];

        if (data.occupied > 0) {
          const occupiedFee = this.calculateOccupiedPricing(unitType, example.totalUnits, totalOccupied);
          const occupiedTotal = occupiedFee * data.occupied;
          grandTotal += occupiedTotal;

          avgManagementFee += occupiedFee * data.occupied;
          managementFeeCount += data.occupied;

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

      const averageManagementFee = managementFeeCount > 0 ? avgManagementFee / managementFeeCount : 0;

      // Update unit charges display - show charges for each unit type that has occupied units
      const managementFeeElement = exampleCard.querySelector('.example-details p strong');
      if (managementFeeElement && managementFeeElement.parentNode) {
        let unitChargesHtml = '';

        Object.keys(example.portfolio).forEach(unitType => {
          const data = example.portfolio[unitType];
          if (data.occupied > 0) {
            const occupiedFee = this.calculateOccupiedPricing(unitType, example.totalUnits, totalOccupied);
            const unitTypeName = this.formatUnitTypeName(unitType);
            if (unitChargesHtml) unitChargesHtml += '<br>';
            unitChargesHtml += `<strong>${unitTypeName} unit charge:</strong> KES ${occupiedFee.toFixed(2)}`;
          }
        });

        managementFeeElement.parentNode.innerHTML = unitChargesHtml;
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
