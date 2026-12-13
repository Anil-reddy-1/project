/**
 * ProductFormModal Component
 * Modal for adding/editing products with image upload
 */

import { useState, useEffect } from 'react';
import { Modal, ActionButton, Input, Label } from '../ui';
import { ImageUploadZone } from './ImageUploadZone';
import { BundleFields } from './BundleFields';
import { validateBundleFields } from '../../lib/bundle';
import { productService } from '../../services';
import type { Product, CreateProductData, UpdateProductData } from '../../types';
import { X } from 'lucide-react';

interface ImageItem {
  id: string;
  file?: File;
  url: string;
  isPrimary: boolean;
  displayOrder: number;
  isUploading?: boolean;
  uploadProgress?: number;
}

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: Product | null;
  onSaved: () => void;
}

export function ProductFormModal({
  isOpen,
  onClose,
  product,
  onSaved,
}: ProductFormModalProps) {
  const isEditMode = !!product;

  // Form state
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    costPrice: '',
    price: '',
    displayPrice: '',
    minimumMarginPercent: '',
    quantity: '',
    unit: 'pcs',
    minStock: '',
    maxStock: '',
    minOrderQuantity: '1',
    status: 'active' as 'active' | 'inactive',
  });

  const [bundle, setBundle] = useState({ bundleSize: '', bundlePrice: '' });
  const [initialBundle, setInitialBundle] = useState({ bundleSize: '', bundlePrice: '' });
  const [categoryTags, setCategoryTags] = useState<string[]>([]);
  const [categoryInput, setCategoryInput] = useState('');
  const [images, setImages] = useState<ImageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load product data for editing
  useEffect(() => {
    if (isEditMode && product) {
      setFormData({
        sku: product.sku,
        name: product.name,
        description: product.description || '',
        costPrice: product.costPrice != null ? product.costPrice.toString() : '',
        price: (product.sellingPrice ?? product.price ?? '').toString(),
        displayPrice: product.displayPrice != null ? product.displayPrice.toString() : '',
        minimumMarginPercent: product.minimumMarginPercent != null ? product.minimumMarginPercent.toString() : '',
        quantity: product.quantity.toString(),
        unit: product.unit,
        minStock: product.minStock.toString(),
        maxStock: product.maxStock?.toString() || '',
        minOrderQuantity: product.minOrderQuantity.toString(),
        status: product.status,
      });
      const loadedBundle = {
        bundleSize: product.bundle ? String(product.bundle.size) : '',
        bundlePrice: product.bundle ? String(product.bundle.price) : '',
      };
      setBundle(loadedBundle);
      setInitialBundle(loadedBundle);
      setCategoryTags(product.categoryTags || []);
      
      // Load existing images
      const existingImages: ImageItem[] = product.images.map((img, _idx) => ({
        id: img.id,
        url: img.url,
        isPrimary: img.isPrimary,
        displayOrder: img.displayOrder,
      }));
      setImages(existingImages);
    } else {
      // Reset form for new product
      setFormData({
        sku: '',
        name: '',
        description: '',
        costPrice: '',
        price: '',
        displayPrice: '',
        minimumMarginPercent: '',
        quantity: '',
        unit: 'pcs',
        minStock: '',
        maxStock: '',
        minOrderQuantity: '1',
        status: 'active',
      });
      setBundle({ bundleSize: '', bundlePrice: '' });
      setInitialBundle({ bundleSize: '', bundlePrice: '' });
      setCategoryTags([]);
      setImages([]);
    }
    setErrors({});
  }, [isEditMode, product, isOpen]);

  // Handle form field change
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  // Handle category tag addition
  const handleAddCategory = () => {
    const trimmed = categoryInput.trim();
    if (trimmed && !categoryTags.includes(trimmed)) {
      setCategoryTags([...categoryTags, trimmed]);
      setCategoryInput('');
    }
  };

  // Handle category tag removal
  const handleRemoveCategory = (category: string) => {
    setCategoryTags(categoryTags.filter((c) => c !== category));
  };

  // Handle category input key press
  const handleCategoryKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCategory();
    }
  };

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.sku.trim()) newErrors.sku = 'SKU is required';
    if (!formData.name.trim()) newErrors.name = 'Product name is required';
    if (!formData.price || parseFloat(formData.price) <= 0) {
      newErrors.price = 'Valid selling price is required';
    }
    if (formData.displayPrice && formData.price) {
      const disp = parseFloat(formData.displayPrice);
      const sell = parseFloat(formData.price);
      if (disp > 0 && sell > 0 && sell > disp) {
        newErrors.displayPrice = 'Display price (MRP) must be greater than or equal to selling price';
      }
    }
    const bundleError = validateBundleFields({ ...bundle, bundleDisplayPrice: '' });
    if (bundleError) newErrors.bundle = bundleError;
    if (!formData.quantity || parseInt(formData.quantity) < 0) {
      newErrors.quantity = 'Valid quantity is required';
    }
    if (!formData.minStock || parseInt(formData.minStock) < 0) {
      newErrors.minStock = 'Valid low stock alert level is required';
    }
    if (!formData.minOrderQuantity || parseInt(formData.minOrderQuantity) <= 0) {
      newErrors.minOrderQuantity = 'Valid minimum order quantity is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Upload new images first
      const newImageFiles = images.filter((img) => img.file).map((img) => img.file!);
      
      const costVal = formData.costPrice ? parseFloat(formData.costPrice) : undefined;
      const displayVal = formData.displayPrice ? parseFloat(formData.displayPrice) : undefined;
      const minMarginVal = formData.minimumMarginPercent ? parseFloat(formData.minimumMarginPercent) : undefined;
      const sellingVal = parseFloat(formData.price);

      // Bundle: on edit send only when changed ('' clears); the MRP is left to the Pricing screen
      const bundleChanged =
        bundle.bundleSize !== initialBundle.bundleSize || bundle.bundlePrice !== initialBundle.bundlePrice;
      const bundleCleared = bundle.bundleSize === '' && bundle.bundlePrice === '';
      const bundlePayload: Pick<UpdateProductData, 'bundleSize' | 'bundlePrice'> =
        !bundleChanged
          ? {}
          : bundleCleared
            ? { bundleSize: '', bundlePrice: '' }
            : { bundleSize: parseInt(bundle.bundleSize), bundlePrice: parseFloat(bundle.bundlePrice) };

      // Prepare product data
      const productData: CreateProductData | UpdateProductData = {
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        price: sellingVal,
        sellingPrice: sellingVal,
        costPrice: costVal,
        displayPrice: displayVal,
        minimumMarginPercent: minMarginVal,
        quantity: parseInt(formData.quantity),
        unit: formData.unit,
        minStock: parseInt(formData.minStock),
        maxStock: formData.maxStock ? parseInt(formData.maxStock) : undefined,
        minOrderQuantity: parseInt(formData.minOrderQuantity),
        status: formData.status,
        categoryTags: categoryTags.length > 0 ? categoryTags : undefined,
        ...bundlePayload,
      };

      if (isEditMode && product) {
        // Update existing product
        await productService.updateProduct(product.id, productData, newImageFiles);
      } else {
        // Create new product
        const createData: CreateProductData = {
          sku: formData.sku.trim(),
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          price: sellingVal,
          sellingPrice: sellingVal,
          costPrice: costVal,
          displayPrice: displayVal,
          minimumMarginPercent: minMarginVal,
          quantity: parseInt(formData.quantity),
          unit: formData.unit,
          minStock: parseInt(formData.minStock),
          maxStock: formData.maxStock ? parseInt(formData.maxStock) : undefined,
          minOrderQuantity: parseInt(formData.minOrderQuantity),
          status: formData.status,
          categoryTags: categoryTags.length > 0 ? categoryTags : undefined,
          // On create, an empty bundle is simply not sent
          ...(bundleCleared ? {} : bundlePayload),
        };
        await productService.createProduct(createData, newImageFiles);
      }

      onSaved();
      onClose();
    } catch (error: any) {
      console.error('Failed to save product:', error);
      alert(error.response?.data?.message || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Product' : 'Add New Product'}
      size="xl"
      footer={
        <>
          <ActionButton variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </ActionButton>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              loading
                ? 'bg-line text-ink-2 cursor-not-allowed'
                : 'bg-forest text-white hover:bg-forest'
            }`}
          >
            {loading ? 'Saving...' : isEditMode ? 'Update Product' : 'Create Product'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div>
          <h3 className="text-lg font-semibold text-ink mb-4">
            Basic Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* SKU */}
            <div>
              <Label htmlFor="sku">
                SKU <span className="text-bad">*</span>
              </Label>
              <Input
                id="sku"
                name="sku"
                value={formData.sku}
                onChange={handleChange}
                placeholder="e.g., PROD-001"
                disabled={isEditMode || loading}
                className={errors.sku ? 'border-bad' : ''}
              />
              {errors.sku && (
                <p className="text-xs text-bad mt-1">{errors.sku}</p>
              )}
            </div>

            {/* Product Name */}
            <div>
              <Label htmlFor="name">
                Product Name <span className="text-bad">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g., Premium Cotton T-Shirt"
                disabled={loading}
                className={errors.name ? 'border-bad' : ''}
              />
              {errors.name && (
                <p className="text-xs text-bad mt-1">{errors.name}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="mt-4">
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Product description..."
              disabled={loading}
              rows={3}
              className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-forest/30"
            />
          </div>

          {/* Category Tags */}
          <div className="mt-4">
            <Label htmlFor="category">Categories</Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="category"
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value)}
                onKeyPress={handleCategoryKeyPress}
                placeholder="Add category and press Enter"
                disabled={loading}
              />
              <ActionButton
                type="button"
                variant="secondary"
                onClick={handleAddCategory}
                disabled={loading || !categoryInput.trim()}
              >
                Add
              </ActionButton>
            </div>
            {categoryTags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {categoryTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center px-3 py-1 bg-forest-tint text-forest-2 rounded-full text-sm"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(tag)}
                      disabled={loading}
                      className="ml-2 hover:text-forest"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Stock & Pricing */}
        <div>
          <h3 className="text-lg font-semibold text-ink mb-1">
            Stock & Pricing
          </h3>
          <p className="text-xs text-ink-3 mb-4">
            All four price fields can also be managed on the{' '}
            <a href="/admin/pricing" className="text-forest hover:underline">
              Pricing &amp; Margins
            </a>{' '}
            page after the product is created.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Cost Price */}
            <div>
              <Label htmlFor="costPrice">
                Cost Price <span className="text-ink-3 font-normal text-xs">(private)</span>
              </Label>
              <Input
                id="costPrice"
                name="costPrice"
                type="number"
                step="0.01"
                min="0"
                value={formData.costPrice}
                onChange={handleChange}
                placeholder="0.00"
                disabled={loading}
              />
              <p className="text-xs text-ink-3 mt-1">Your acquisition cost. Never shown to buyers.</p>
            </div>

            {/* Display Price (MRP) */}
            <div>
              <Label htmlFor="displayPrice">
                Display Price / MRP <span className="text-ink-3 font-normal text-xs">(optional)</span>
              </Label>
              <Input
                id="displayPrice"
                name="displayPrice"
                type="number"
                step="0.01"
                min="0"
                value={formData.displayPrice}
                onChange={handleChange}
                placeholder="0.00"
                disabled={loading}
                className={errors.displayPrice ? 'border-bad' : ''}
              />
              {errors.displayPrice && (
                <p className="text-xs text-bad mt-1">{errors.displayPrice}</p>
              )}
              <p className="text-xs text-ink-3 mt-1">Shown with strikethrough to communicate discount.</p>
            </div>

            {/* Selling Price */}
            <div>
              <Label htmlFor="price">
                Selling Price <span className="text-bad">*</span>
              </Label>
              <Input
                id="price"
                name="price"
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={handleChange}
                placeholder="0.00"
                disabled={loading}
                className={errors.price ? 'border-bad' : ''}
              />
              {errors.price && (
                <p className="text-xs text-bad mt-1">{errors.price}</p>
              )}
              {/* Live margin indicator */}
              {formData.costPrice && formData.price && parseFloat(formData.costPrice) > 0 && parseFloat(formData.price) > 0 && (() => {
                const cost = parseFloat(formData.costPrice);
                const sell = parseFloat(formData.price);
                const margin = ((sell - cost) / sell * 100).toFixed(1);
                const profit = (sell - cost).toFixed(2);
                const isGood = parseFloat(margin) >= 20;
                return (
                  <p className={`text-xs mt-1 ${isGood ? 'text-ok' : 'text-low'}`}>
                    ₹{profit} profit · {margin}% margin
                  </p>
                );
              })()}
              <p className="text-xs text-ink-3 mt-1">Actual price charged to the buyer.</p>
            </div>

            {/* Minimum Margin % */}
            <div>
              <Label htmlFor="minimumMarginPercent">
                Min. Acceptable Margin % <span className="text-ink-3 font-normal text-xs">(optional)</span>
              </Label>
              <Input
                id="minimumMarginPercent"
                name="minimumMarginPercent"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={formData.minimumMarginPercent}
                onChange={handleChange}
                placeholder="e.g. 20"
                disabled={loading}
              />
              <p className="text-xs text-ink-3 mt-1">Alert when margin falls below this threshold.</p>
            </div>


            {/* Current Stock */}
            <div>
              <Label htmlFor="quantity">
                Current Stock <span className="text-bad">*</span>
              </Label>
              <Input
                id="quantity"
                name="quantity"
                type="number"
                min="0"
                value={formData.quantity}
                onChange={handleChange}
                placeholder="0"
                disabled={loading}
                className={errors.quantity ? 'border-bad' : ''}
              />
              {errors.quantity && (
                <p className="text-xs text-bad mt-1">{errors.quantity}</p>
              )}
            </div>

            {/* Unit */}
            <div>
              <Label htmlFor="unit">Unit</Label>
              <Input
                id="unit"
                name="unit"
                value={formData.unit}
                onChange={handleChange}
                placeholder="e.g., pcs, kg, ltr"
                disabled={loading}
              />
            </div>

            {/* Low Stock Alert Level */}
            <div>
              <Label htmlFor="minStock">
                Low Stock Alert Level <span className="text-bad">*</span>
              </Label>
              <Input
                id="minStock"
                name="minStock"
                type="number"
                min="0"
                value={formData.minStock}
                onChange={handleChange}
                placeholder="0"
                disabled={loading}
                className={errors.minStock ? 'border-bad' : ''}
              />
              {errors.minStock && (
                <p className="text-xs text-bad mt-1">{errors.minStock}</p>
              )}
              <p className="text-xs text-ink-2 mt-1">
                Alert when stock falls below this level
              </p>
            </div>

            {/* Max Stock */}
            <div>
              <Label htmlFor="maxStock">Maximum Stock</Label>
              <Input
                id="maxStock"
                name="maxStock"
                type="number"
                min="0"
                value={formData.maxStock}
                onChange={handleChange}
                placeholder="Optional"
                disabled={loading}
              />
            </div>

            {/* Min Order Quantity */}
            <div>
              <Label htmlFor="minOrderQuantity">
                Minimum Order Quantity <span className="text-bad">*</span>
              </Label>
              <Input
                id="minOrderQuantity"
                name="minOrderQuantity"
                type="number"
                min="1"
                value={formData.minOrderQuantity}
                onChange={handleChange}
                placeholder="1"
                disabled={loading}
                className={errors.minOrderQuantity ? 'border-bad' : ''}
              />
              {errors.minOrderQuantity && (
                <p className="text-xs text-bad mt-1">
                  {errors.minOrderQuantity}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Wholesale bundle */}
        <div>
          <BundleFields
            value={{ ...bundle, bundleDisplayPrice: '' }}
            onChange={(v) => setBundle({ bundleSize: v.bundleSize, bundlePrice: v.bundlePrice })}
            sellingPrice={formData.price ? parseFloat(formData.price) : null}
            costPrice={formData.costPrice ? parseFloat(formData.costPrice) : null}
            minimumMarginPercent={formData.minimumMarginPercent ? parseFloat(formData.minimumMarginPercent) : null}
            showMrp={false}
          />
        </div>

        {/* Status */}
        <div>
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            disabled={loading}
            className="w-full px-3 py-2 border border-line rounded-md focus:outline-none focus:ring-2 focus:ring-forest/30"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* Images */}
        <div>
          <h3 className="text-lg font-semibold text-ink mb-4">
            Product Images
          </h3>
          <ImageUploadZone
            images={images}
            onChange={setImages}
            maxImages={10}
            disabled={loading}
          />
        </div>
      </form>
    </Modal>
  );
}
