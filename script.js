class LandlordPricingCalculator {
  constructor() {
    this.f0 = 3;
    this.beta = 0.1;
    this.vacancyFee = 20;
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

  calculateScalingFee(totalUnits) {
    if (totalUnits === 0) return 0;
    // More aggressive scaling that provides better economies of scale
    // Uses logarithmic scaling for larger portfolios
    if (totalUnits <= 10) {
      return this.f0 / (1 + this.beta * Math.sqrt(totalUnits));
    } else if (totalUnits <= 50) {
      return this.f0 / (1 + this.beta * Math.log(totalUnits) * 2);
    } else {
      return this.f0 / (1 + this.beta * Math.log(totalUnits) * 3);
    }
  }

  calculate() {
    const basePrices = this.getBasePrices();
    const portfolio = this.getPortfolioData();

    // Calculate total units
    const totalUnits = Object.values(portfolio).reduce((sum, data) => sum + data.total, 0);

    if (totalUnits === 0) {
      alert('Please enter at least one unit in your portfolio.');
      return;
    }

    // Calculate scaling fee with minimum threshold
    const scalingFee = Math.max(0.5, this.calculateScalingFee(totalUnits));

    // Calculate breakdown
    const breakdown = {};
    let grandTotal = 0;
    let totalVacant = 0;

    Object.keys(portfolio).forEach(unitType => {
      const data = portfolio[unitType];
      const basePrice = basePrices[unitType];

      if (data.total > 0) {
        const occupiedFee = basePrice + scalingFee;
        const vacantFee = basePrice + scalingFee + this.vacancyFee;

        const occupiedTotal = occupiedFee * data.occupied;
        const vacantTotal = vacantFee * data.vacant;

        breakdown[unitType] = {
          occupied: {
            count: data.occupied,
            feePerUnit: occupiedFee,
            total: occupiedTotal
          },
          vacant: {
            count: data.vacant,
            feePerUnit: vacantFee,
            total: vacantTotal
          },
          unitTotal: occupiedTotal + vacantTotal
        };

        grandTotal += occupiedTotal + vacantTotal;
        totalVacant += data.vacant;
      }
    });

    this.displayResults(totalUnits, scalingFee, totalVacant, breakdown, grandTotal);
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
      const scalingFee = Math.max(0.5, this.calculateScalingFee(example.totalUnits));
      let grandTotal = 0;
      const exampleCard = document.querySelectorAll('.example-card')[index];
      const breakdownItems = exampleCard.querySelectorAll('.breakdown-item');
      let itemIndex = 0;

      // Update scaling fee
      const scalingFeeElement = exampleCard.querySelector('.example-details p strong');
      if (scalingFeeElement && scalingFeeElement.parentNode) {
        scalingFeeElement.parentNode.innerHTML = `<strong>Scaling Fee:</strong> KES ${scalingFee.toFixed(2)} per unit`;
      }

      Object.keys(example.portfolio).forEach(unitType => {
        const data = example.portfolio[unitType];
        const basePrice = basePrices[unitType];

        if (data.occupied > 0) {
          const occupiedFee = basePrice + scalingFee;
          const occupiedTotal = occupiedFee * data.occupied;
          grandTotal += occupiedTotal;

          if (breakdownItems[itemIndex]) {
            const spans = breakdownItems[itemIndex].querySelectorAll('span');
            if (spans.length >= 2) {
              spans[1].textContent = `KES ${occupiedTotal.toFixed(2)}`;
            }
            itemIndex++;
          }
        }

        if (data.vacant > 0) {
          const vacantFee = basePrice + scalingFee + this.vacancyFee;
          const vacantTotal = vacantFee * data.vacant;
          grandTotal += vacantTotal;

          if (breakdownItems[itemIndex]) {
            const spans = breakdownItems[itemIndex].querySelectorAll('span');
            if (spans.length >= 2) {
              spans[1].textContent = `KES ${vacantTotal.toFixed(2)}`;
            }
            itemIndex++;
          }
        }
      });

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
