/**
 * Assign Delivery Modal
 * Modal for admins to assign orders to delivery partners
 */

import { useState, useEffect } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X, User, Phone, Mail, Truck, AlertCircle } from 'lucide-react';
import { useDeliveryPartners } from '../../hooks/useDeliveryPartners';
import { Button, LoadingSpinner, Alert } from '../ui';
import type { Order } from '../../services/order.service';

interface AssignDeliveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  onSuccess?: () => void;
}

export function AssignDeliveryModal({
  isOpen,
  onClose,
  order,
  onSuccess,
}: AssignDeliveryModalProps) {
  const { partners, loading, assigning, fetchPartners, assignDeliveryToOrder } = useDeliveryPartners();
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchPartners();
      setSelectedPartnerId('');
      setNotes('');
    }
  }, [isOpen, fetchPartners]);

  const handleAssign = async () => {
    if (!selectedPartnerId || !order) return;

    const success = await assignDeliveryToOrder(order.id, selectedPartnerId, notes || undefined);
    
    if (success) {
      onSuccess?.();
      onClose();
    }
  };

  if (!isOpen || !order) return null;

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && !assigning && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-ink/50" />
        <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center p-4">
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className="pointer-events-auto bg-surface rounded-card shadow-soft border border-line max-w-2xl w-full max-h-[90vh] overflow-hidden focus:outline-none"
      >
        <DialogPrimitive.Title className="sr-only">Assign delivery partner</DialogPrimitive.Title>
        {/* Header */}
        <div className="p-6 border-b border-line">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-card bg-forest-tint flex items-center justify-center">
                <Truck className="w-5 h-5 text-forest" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-ink">Assign Delivery Partner</h2>
                <p className="text-sm text-ink-2">Order #{order.orderNumber}</p>
              </div>
            </div>
            <button
              aria-label="Close dialog"
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-sunk flex items-center justify-center transition-colors"
              disabled={assigning}
            >
              <X className="w-5 h-5 text-ink-2" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {/* Order Info */}
          <div className="bg-paper rounded-card p-4 mb-6">
            <h3 className="text-sm font-semibold text-ink mb-2">Order Details</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-ink-2">Customer:</span>
                <p className="font-semibold text-ink">{order.deliveryAddress.name}</p>
              </div>
              <div>
                <span className="text-ink-2">Amount:</span>
                <p className="font-semibold text-ink">₹{order.totalAmount.toFixed(2)}</p>
              </div>
              <div className="col-span-2">
                <span className="text-ink-2">Delivery Location:</span>
                <p className="font-semibold text-ink">
                  {order.deliveryAddress.city}, {order.deliveryAddress.state}
                </p>
              </div>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex justify-center py-8">
              <LoadingSpinner />
            </div>
          )}

          {/* No Partners */}
          {!loading && partners.length === 0 && (
            <Alert variant="warning">
              <AlertCircle className="h-4 w-4" />
              <div>
                <p className="font-semibold">No delivery partners available</p>
                <p className="text-sm mt-1">
                  Please create delivery partner accounts before assigning deliveries.
                </p>
              </div>
            </Alert>
          )}

          {/* Partners List */}
          {!loading && partners.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-ink">Select Delivery Partner</h3>
              
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {partners.map((partner) => (
                  <div
                    key={partner.id}
                    onClick={() => setSelectedPartnerId(partner.id)}
                    className={`p-4 rounded-card border-2 cursor-pointer transition-all ${
                      selectedPartnerId === partner.id
                        ? 'border-forest bg-forest-tint'
                        : 'border-line hover:border-line hover:bg-paper'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        selectedPartnerId === partner.id
                          ? 'border-forest bg-forest'
                          : 'border-line'
                      }`}>
                        {selectedPartnerId === partner.id && (
                          <div className="w-2 h-2 rounded-full bg-surface"></div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <User className="w-4 h-4 text-ink-2" />
                          <p className="font-semibold text-ink">{partner.name}</p>
                          <span className="text-xs bg-[#E3F1EA] text-[#1B5A3F] px-2 py-0.5 rounded-full">
                            {partner.status}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-ink-2">
                          <div className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            <span>{partner.email}</span>
                          </div>
                          {partner.phone && (
                            <div className="flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              <span>{partner.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-semibold text-ink mb-2">
                  Assignment Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any special instructions for the delivery partner..."
                  className="w-full px-4 py-3 border border-line rounded-card focus:ring-2 focus:ring-forest/30 focus:border-forest resize-none"
                  rows={3}
                  maxLength={500}
                />
                <p className="text-xs text-ink-2 mt-1">{notes.length}/500 characters</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-line bg-paper">
          <div className="flex gap-3">
            <Button
              onClick={handleAssign}
              disabled={!selectedPartnerId || assigning || loading}
              className="flex-1"
            >
              {assigning ? 'Assigning...' : 'Assign Delivery'}
            </Button>
            <Button
              variant="outline"
              onClick={onClose}
              disabled={assigning}
            >
              Cancel
            </Button>
          </div>
        </div>
      </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
