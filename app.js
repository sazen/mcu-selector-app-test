// Microcontroller data and simple rules for the Selector Test App
export const MCU_DATA = [
	{
		id: 'stm32f4',
		name: 'STM32F407VG',
		price_usd: 3.5,
		ram_kb: 192,
		flash_kb: 1024,
		features: ['adc', 'dac', 'pwm', 'i2c', 'spi', 'uart', 'dma'],
		power_mw: 50
	},
	{
		id: 'esp32-c3',
		name: 'ESP32-C3',
		price_usd: 2.8,
		ram_kb: 400,
		flash_kb: 4000,
		features: ['wifi', 'bluetooth', 'adc', 'pwm', 'spi', 'uart'],
		power_mw: 120
	},
	{
		id: 'attiny85',
		name: 'ATTiny85',
		price_usd: 1.2,
		ram_kb: 6,
		flash_kb: 8,
		features: ['adc', 'pwm', 'i2c'],
		power_mw: 5
	}
];

export const RULES_DATA = {
	ui_options: [
		{
			category: 'Power',
			options: [
				{ featureId: 'low_power', label: 'Low Power', constraints: { max_power_mw: 20 } },
				{ featureId: 'medium_power', label: 'Medium Power', constraints: { max_power_mw: 100 } }
			]
		},
		{
			category: 'Features',
			options: [
				{ featureId: 'wifi', label: 'Wi‑Fi', constraints: { has_feature: 'wifi' } },
				{ featureId: 'i2c', label: 'I2C', constraints: { has_feature: 'i2c' } },
				{ featureId: 'adc', label: 'ADC', constraints: { has_feature: 'adc' } }
			]
		},
		{
			category: 'Cost',
			options: [
				{ featureId: 'budget', label: 'Budget (<$2)', constraints: { max_price: 2 } },
				{ featureId: 'midrange', label: 'Mid ($2-$4)', constraints: { min_price: 2, max_price: 4 } }
			]
		}
	]
};

// Internal state
const selectedFeatures = new Set();

// Build a quick lookup map from featureId -> constraints
const CONSTRAINTS_MAP = {};
RULES_DATA.ui_options.forEach(cat => {
	cat.options.forEach(opt => {
		CONSTRAINTS_MAP[opt.featureId] = opt.constraints || {};
	});
});

function createEl(tag, attrs = {}, text = '') {
	const el = document.createElement(tag);
	Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k]));
	if (text) el.textContent = text;
	return el;
}

export function renderFilters() {
	const container = document.getElementById('filters-container');
	if (!container) return;
	container.innerHTML = '';

	RULES_DATA.ui_options.forEach(group => {
		const groupEl = createEl('div', { class: 'filter-group' });
		const title = createEl('div', { class: 'filter-group-title' }, group.category);
		groupEl.appendChild(title);

		const optsEl = createEl('div', { class: 'filter-options' });
		group.options.forEach(opt => {
			const btn = createEl('button', {
				class: 'filter-button',
				'data-feature-id': opt.featureId,
				type: 'button'
			}, opt.label);

			btn.addEventListener('click', () => handleSelection(opt.featureId));
			optsEl.appendChild(btn);
		});

		groupEl.appendChild(optsEl);
		container.appendChild(groupEl);
	});
}

export function handleSelection(featureId) {
	const button = document.querySelector(`button[data-feature-id="${featureId}"]`);
	if (!button) return;

	if (selectedFeatures.has(featureId)) {
		selectedFeatures.delete(featureId);
		button.classList.remove('selected');
	} else {
		selectedFeatures.add(featureId);
		button.classList.add('selected');
	}

	const status = document.getElementById('status-message');
	if (status) {
		status.textContent = `${selectedFeatures.size} filter(s) selected`;
	}
}

function matchesConstraints(chip, constraints) {
	if (!constraints) return true;
	if (constraints.has_feature) {
		if (!chip.features.includes(constraints.has_feature)) return false;
	}
	if (typeof constraints.max_price === 'number') {
		if (!(chip.price_usd <= constraints.max_price)) return false;
	}
	if (typeof constraints.min_price === 'number') {
		if (!(chip.price_usd >= constraints.min_price)) return false;
	}
	if (typeof constraints.max_power_mw === 'number') {
		if (!(chip.power_mw <= constraints.max_power_mw)) return false;
	}
	if (typeof constraints.min_ram_kb === 'number') {
		if (!(chip.ram_kb >= constraints.min_ram_kb)) return false;
	}
	return true;
}

export function generatePrompt() {
	const queryEl = document.getElementById('user-query-input');
	const outputEl = document.getElementById('final-prompt-output');
	const status = document.getElementById('status-message');
	if (!outputEl || !queryEl) return;

	const userQuery = queryEl.value.trim();
	const selections = Array.from(selectedFeatures);

	// Filter MCUs based on selections (simple boolean checks)
	let filtered = MCU_DATA.slice();
	selections.forEach(sel => {
		const constraints = CONSTRAINTS_MAP[sel] || {};
		filtered = filtered.filter(chip => matchesConstraints(chip, constraints));
	});

	// Build a simple prompt
	let prompt = 'User request:\n';
	prompt += userQuery ? `${userQuery}\n\n` : '\n';
	prompt += `Selected filters: ${selections.join(', ') || 'none'}\n\n`;
	prompt += 'Matching MCUs:\n';
	if (filtered.length === 0) {
		prompt += '  (no matching MCUs found)\n';
	} else {
		filtered.forEach(chip => {
			prompt += `- ${chip.name} (id: ${chip.id}): $${chip.price_usd}, RAM ${chip.ram_kb}KB, Flash ${chip.flash_kb}KB, features: ${chip.features.join(', ')}\n`;
		});
	}

	prompt += '\nProvide a short recommendation for which MCU to choose and why, given the user request.';

	outputEl.textContent = prompt;
	if (status) status.textContent = `Found ${filtered.length} matching MCU(s)`;
}

// Initialize when DOM is ready
if (typeof window !== 'undefined') {
	window.addEventListener('DOMContentLoaded', () => {
		renderFilters();
		const genBtn = document.getElementById('generate-button');
		if (genBtn) genBtn.addEventListener('click', generatePrompt);
	});
}

