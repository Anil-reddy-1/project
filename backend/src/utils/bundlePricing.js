const { ValidationError } = require('./error');

/**
 * Bundle (wholesale) pricing maths and validation. Pure: no DB access.
 * One bundle per product: bundleSize units sold together at bundlePrice.
 */

const isSet = (v) => v !== undefined && v !== null && v !== '';
const round2 = (n) => parseFloat(Number(n).toFixed(2));

/**
 * Throws ValidationError unless the bundle fields are valid:
 * size and price both set or both unset; size an integer >= 2; prices > 0;
 * bundleDisplayPrice only allowed alongside a bundle.
 */
function validateBundleInput({ bundleSize, bundlePrice, bundleDisplayPrice } = {}) {
  const hasSize = isSet(bundleSize);
  const hasPrice = isSet(bundlePrice);
  const errors = [];

  if (hasSize !== hasPrice) {
    errors.push('bundleSize and bundlePrice must be provided together');
  }
  if (hasSize) {
    const size = Number(bundleSize);
    if (!Number.isInteger(size) || size < 2) {
      errors.push('bundleSize must be a whole number of at least 2');
    }
  }
  if (hasPrice && !(Number(bundlePrice) > 0)) {
    errors.push('bundlePrice must be greater than 0');
  }
  if (isSet(bundleDisplayPrice)) {
    if (!hasSize || !hasPrice) {
      errors.push('bundleDisplayPrice requires a bundle (bundleSize and bundlePrice)');
    } else if (!(Number(bundleDisplayPrice) > 0)) {
      errors.push('bundleDisplayPrice must be greater than 0');
    }
  }

  if (errors.length > 0) {
    throw new ValidationError(errors[0], errors);
  }
}

/**
 * Derived bundle values, or null when the product has no bundle.
 */
function computeBundleMetrics({
  bundleSize,
  bundlePrice,
  bundleDisplayPrice,
  sellingPrice,
  displayPrice,
  costPrice,
  minimumMarginPercent,
} = {}) {
  if (!isSet(bundleSize) || !isSet(bundlePrice)) return null;

  const size = Number(bundleSize);
  const price = Number(bundlePrice);
  const selling = isSet(sellingPrice) ? Number(sellingPrice) : null;
  const display = isSet(displayPrice) ? Number(displayPrice) : null;
  const cost = isSet(costPrice) ? Number(costPrice) : null;
  const floor = isSet(minimumMarginPercent) ? Number(minimumMarginPercent) : null;

  let bundleMrp = null;
  if (isSet(bundleDisplayPrice)) bundleMrp = Number(bundleDisplayPrice);
  else if (display !== null && display > 0) bundleMrp = display * size;

  const discountPercent =
    bundleMrp !== null && bundleMrp > 0 ? round2(((bundleMrp - price) / bundleMrp) * 100) : null;

  const savings = selling !== null && selling > 0 ? selling * size - price : null;
  const savingsVsRetail = savings !== null && savings > 0 ? round2(savings) : null;

  const marginPercent =
    cost !== null && cost > 0 && price > 0 ? round2(((price - cost * size) / price) * 100) : null;
  const belowMarginFloor = marginPercent !== null && floor !== null && marginPercent < floor;

  return {
    size,
    price: round2(price),
    displayPrice: bundleMrp !== null ? round2(bundleMrp) : null,
    perUnitPrice: round2(price / size),
    discountPercent,
    savingsVsRetail,
    marginPercent,
    belowMarginFloor,
  };
}

/** Units of stock a cart/order line consumes. */
function bundleUnits(quantity, bundleSize) {
  return Number(quantity) * Number(bundleSize);
}

const BUNDLE_KEYS = ['bundleSize', 'bundlePrice', 'bundleDisplayPrice'];
const toNullable = (v) => (isSet(v) ? Number(v) : null);

/**
 * Merge an update request over the product's current bundle fields and validate the result,
 * so a partial update can never leave a half-set bundle.
 * `changed` is false when the input mentions no bundle field. Empty string / null clear a field;
 * clearing the bundle also clears bundleDisplayPrice unless one is supplied (which then fails validation).
 */
function resolveBundleUpdate(current = {}, input = {}) {
  const mentioned = BUNDLE_KEYS.filter((k) => input[k] !== undefined);
  const merged = {
    bundleSize: toNullable(current.bundleSize),
    bundlePrice: toNullable(current.bundlePrice),
    bundleDisplayPrice: toNullable(current.bundleDisplayPrice),
  };
  if (mentioned.length === 0) return { changed: false, ...merged };

  mentioned.forEach((k) => {
    merged[k] = toNullable(input[k]);
  });
  if (merged.bundleSize === null && merged.bundlePrice === null && input.bundleDisplayPrice === undefined) {
    merged.bundleDisplayPrice = null;
  }
  validateBundleInput(merged);
  return { changed: true, ...merged };
}

/**
 * Public view of bundle metrics. Margin fields are admin-only (includeCost).
 */
function toBundleView(metrics, includeCost = false) {
  if (!metrics) return null;
  const view = {
    size: metrics.size,
    price: metrics.price,
    displayPrice: metrics.displayPrice,
    perUnitPrice: metrics.perUnitPrice,
    discountPercent: metrics.discountPercent,
    savingsVsRetail: metrics.savingsVsRetail,
  };
  if (includeCost) {
    view.marginPercent = metrics.marginPercent;
    view.belowMarginFloor = metrics.belowMarginFloor;
  }
  return view;
}

module.exports = { validateBundleInput, computeBundleMetrics, bundleUnits, resolveBundleUpdate, toBundleView };
