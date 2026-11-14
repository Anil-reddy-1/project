/**
 * AddressSelector Component
 * Allows users to select or manage delivery addresses
 */

import { useState, useEffect } from 'react';
import { MapPin, Plus, Check, Edit2, Trash2 } from 'lucide-react';
import type { Address } from '../../types/address.types';
import { addressService } from '../../services/address.service';
import { showSuccessToast, showErrorToast } from '../../utils/toast';

interface AddressSelectorProps {
  selectedAddressId: string | null;
  onAddressSelect: (addressId: string) => void;
  onAddAddress?: () => void;
  onEditAddress?: (addressId: string) => void;
  compact?: boolean;
}

export function AddressSelector({
  selectedAddressId,
  onAddressSelect,
  onAddAddress,
  onEditAddress,
  compact = false,
}: AddressSelectorProps) {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  /**
   * Load addresses on mount
   */
  useEffect(() => {
    loadAddresses();
  }, []);

  /**
   * Load all user addresses
   */
  const loadAddresses = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await addressService.getAddresses();
      setAddresses(response.data.addresses);

      // Auto-select default address if nothing selected
      if (!selectedAddressId && response.data.addresses.length > 0) {
        const defaultAddress = response.data.addresses.find(addr => addr.isDefault);
        if (defaultAddress) {
          onAddressSelect(defaultAddress.id);
        }
      }
    } catch (err: any) {
      const errorMessage = err?.message || 'Failed to load addresses';
      setError(errorMessage);
      console.error('Error loading addresses:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle address deletion
   */
  const handleDelete = async (addressId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!confirm('Are you sure you want to delete this address?')) {
      return;
    }

    setDeletingId(addressId);
    try {
      await addressService.deleteAddress(addressId);
      showSuccessToast('Address deleted');
      
      // Reload addresses
      await loadAddresses();
      
      // If deleted address was selected, clear selection
      if (selectedAddressId === addressId) {
        onAddressSelect('');
      }
    } catch (err: any) {
      const errorMessage = err?.message || 'Failed to delete address';
      showErrorToast(errorMessage);
      console.error('Error deleting address:', err);
    } finally {
      setDeletingId(null);
    }
  };

  /**
   * Handle edit click
   */
  const handleEdit = (addressId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEditAddress) {
      onEditAddress(addressId);
    }
  };

  /**
   * Format address for display
   */
  const formatAddress = (address: Address): string => {
    const parts = [
      address.addressLine1,
      address.addressLine2,
      address.city,
      address.state,
      address.postalCode,
    ].filter(Boolean);
    return parts.join(', ');
  };

  /**
   * Loading state
   */
  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2].map(i => (
          <div key={i} className="h-24 bg-sunk border border-line rounded-card animate-pulse" />
        ))}
      </div>
    );
  }

  /**
   * Error state
   */
  if (error) {
    return (
      <div className="p-4 rounded-card bg-[#F6E1DC] border border-bad/30">
        <p className="text-sm text-bad font-medium">{error}</p>
        <button
          onClick={loadAddresses}
          className="mt-2 text-sm text-bad hover:text-bad font-medium underline underline-offset-4"
        >
          Try again
        </button>
      </div>
    );
  }

  /**
   * Empty state
   */
  if (addresses.length === 0) {
    return (
      <div className="text-center py-10 px-4 border border-dashed border-line bg-paper rounded-card">
        <MapPin className="w-10 h-10 mx-auto text-gold-ink mb-3" strokeWidth={1.25} />
        <p className="font-display text-base text-ink font-medium mb-1">No delivery addresses</p>
        <p className="text-xs text-ink-2 mb-5">Add an address to continue with checkout</p>
        {onAddAddress && (
          <button
            onClick={onAddAddress}
            className="shop-btn-primary h-10 px-5"
          >
            <Plus className="w-4 h-4" />
            Add address
          </button>
        )}
      </div>
    );
  }

  /**
   * Address list
   */
  return (
    <div className="space-y-3">
      {/* Header */}
      {!compact && (
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-gold-ink" />
            <h3 className="shop-heading text-lg">Delivery address</h3>
          </div>
          {onAddAddress && (
            <button
              onClick={onAddAddress}
              className="shop-btn-ghost text-ink"
            >
              <Plus className="w-4 h-4" />
              Add new
            </button>
          )}
        </div>
      )}

      {/* Address Cards */}
      {addresses.map((address) => {
        const isSelected = address.id === selectedAddressId;
        const isDeleting = deletingId === address.id;

        return (
          <button
            key={address.id}
            onClick={() => onAddressSelect(address.id)}
            disabled={isDeleting}
            className={`w-full text-left p-4 sm:p-5 rounded-card border transition-colors duration-200 ${
              isSelected
                ? 'border-forest bg-paper ring-1 ring-forest'
                : 'border-line hover:border-line bg-surface'
            } ${isDeleting ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <div className="flex gap-3">
              {/* Radio/Check indicator */}
              <div className="flex-shrink-0 pt-0.5">
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'border-forest bg-forest'
                      : 'border-line bg-surface'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 text-white" />}
                </div>
              </div>

              {/* Address Details */}
              <div className="flex-1 min-w-0">
                {/* Name and Default Badge */}
                <div className="flex items-center gap-2 mb-1">
                  <p className="font-display text-[15px] font-medium text-ink">{address.name}</p>
                  {address.isDefault && (
                    <span className="shop-chip border-gold-tint text-gold-ink">
                      Default
                    </span>
                  )}
                </div>

                {/* Phone */}
                <p className="text-xs text-ink-2 tabular-nums mb-2">{address.phone}</p>

                {/* Address */}
                <p className="text-sm text-ink leading-relaxed">
                  {formatAddress(address)}
                </p>
              </div>

              {/* Action Buttons */}
              {!compact && (
                <div className="flex-shrink-0 flex gap-1">
                  {onEditAddress && (
                    <button
                      onClick={(e) => handleEdit(address.id, e)}
                      disabled={isDeleting}
                      className="p-2 text-ink-2 hover:text-ink hover:bg-sunk rounded-full transition-colors disabled:opacity-40" aria-label="Edit address"
                      title="Edit address"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                  
                  {!address.isDefault && (
                    <button
                      onClick={(e) => handleDelete(address.id, e)}
                      disabled={isDeleting}
                      className="p-2 text-bad hover:bg-[#F6E1DC] rounded-full transition-colors disabled:opacity-40" aria-label="Delete address"
                      title="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </button>
        );
      })}

      {/* Add Address Button (Bottom) */}
      {compact && onAddAddress && (
        <button
          onClick={onAddAddress}
          className="w-full flex items-center justify-center gap-2 p-3 border border-dashed border-line rounded-card text-ink-2 hover:border-line hover:text-ink hover:bg-paper transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="text-sm font-medium">Add new address</span>
        </button>
      )}
    </div>
  );
}
