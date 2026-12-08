'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ChevronRight, CreditCard, MapPin, MapPinned, CircleDollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { useCreateOrder } from '@/hooks/useOrders';
import { useCreatePaymentOrder, useVerifyPayment } from '@/hooks/usePayments';
import { couponService } from '@/services/coupon.service';
import Script from 'next/script';
import AadhaarAgeGateModal from '@/components/AadhaarAgeGateModal';
import { handleImageError } from '@/lib/images';
import { formatFullAddress, loadSavedAddresses } from '@/lib/addresses';

const steps = ['Address', 'Payment', 'Review'];

interface SavedAddressItem {
  id: string;
  address: string;
  name: string;
  phone: string;
  isDefault: boolean;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { isAuthenticated, user, isAgeVerified } = useAuth();
  const { items, subtotal, tax, deliveryFee, total, savings, coupon, couponDiscount: cartCouponDiscount, setCoupon, clearCoupon, isEmpty, clear } = useCart();
  const { mutateAsync: createOrder, isPending } = useCreateOrder();
  const { mutateAsync: createPaymentOrder } = useCreatePaymentOrder();
  const { mutateAsync: verifyPayment } = useVerifyPayment();

  const [currentStep, setCurrentStep] = useState(0);
  const [showAadhaarModal, setShowAadhaarModal] = useState(false);

  // Address State (synced with /profile/addresses via localStorage + user profile)
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressItem[]>([]);

  useEffect(() => {
    const loaded = loadSavedAddresses(user as any).map((a) => ({
      id: a.id,
      address: formatFullAddress(a),
      name: `${a.label} · ${a.recipientName}`,
      phone: a.phone,
      isDefault: a.isDefault,
    }));
    setSavedAddresses(loaded);
    const defaultAddr = loaded.find((a) => a.isDefault) || loaded[0];
    if (defaultAddr) {
      setSelectedAddressId(defaultAddr.id);
      setAddress(defaultAddr.address);
    }
  }, [user]);

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>('default-address');
  const [customAddress, setCustomAddress] = useState('');
  const [address, setAddress] = useState('123, Tech Park, Cyber City, Bangalore - 560001');
  const [addressError, setAddressError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi' | 'cod'>('card');
  const [isSuccess, setIsSuccess] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [confirmedSummary, setConfirmedSummary] = useState<{
    itemSubtotal: number;
    deliveryFee: number;
    gstAmount: number;
    couponDiscount: number;
    grandTotal: number;
  } | null>(null);

  // Coupon state (synced with Redux cartSlice)
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  const appliedCoupon = coupon;
  const couponDiscount = cartCouponDiscount;
  // useCart().total already subtracts cartCouponDiscount
  const finalTotal = Math.max(0, total);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Synchronize active address whenever selectedAddressId or savedAddresses change
  useEffect(() => {
    if (selectedAddressId && selectedAddressId !== 'custom') {
      const found = savedAddresses.find((a: SavedAddressItem) => a.id === selectedAddressId) || savedAddresses[0];
      if (found) {
        setAddress(found.address);
      }
    }
  }, [selectedAddressId, savedAddresses]);

  useEffect(() => {
    if (!mounted) return;
    if (!isAuthenticated && !isSuccess) {
      router.push('/login?returnUrl=/checkout');
    }
  }, [mounted, isAuthenticated, isSuccess, router]);

  if (!mounted) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
      </div>
    );
  }

  // Redirect if empty or not authenticated
  if (isEmpty && !isSuccess) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <h2 className="text-2xl font-bold mb-4">Your cart is empty</h2>
        <Button onClick={() => router.push('/products')}>Continue Shopping</Button>
      </div>
    );
  }

  if (!isAuthenticated && !isSuccess) {
    return null;
  }

  // Address validation: valid if a saved address is selected OR custom address has at least 5 chars
  const isAddressValid = Boolean(
    (selectedAddressId && selectedAddressId !== 'custom' && address.trim().length > 0) ||
    (selectedAddressId === 'custom' && customAddress.trim().length >= 5) ||
    address.trim().length >= 5
  );

  const handleSelectSavedAddress = (addr: { id: string; address: string }) => {
    setSelectedAddressId(addr.id);
    setAddress(addr.address);
    setAddressError('');
  };

  const handleCustomAddressChange = (val: string) => {
    setCustomAddress(val);
    setAddressError('');
    if (val.trim().length > 0) {
      setSelectedAddressId('custom');
      setAddress(val.trim());
    } else {
      // Revert to first saved address if input is cleared
      if (savedAddresses.length > 0) {
        setSelectedAddressId(savedAddresses[0].id);
        setAddress(savedAddresses[0].address);
      } else {
        setSelectedAddressId(null);
        setAddress('');
      }
    }
  };

  const handleNext = () => {
    if (currentStep === 0) {
      if (!isAddressValid) {
        setAddressError('Please select a saved address or enter a valid delivery address.');
        return;
      }
      setAddressError('');
    }
    if (currentStep < 2) setCurrentStep(curr => curr + 1);
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep(curr => curr - 1);
  };

  // Handles order creation and age verification redirection
  const handlePlaceOrder = async () => {
    // 21+ Excise Gate: trigger Aadhaar e-KYC modal if not verified
    if (!isAgeVerified && (!user || !user.isVerified)) {
      setShowAadhaarModal(true);
      return;
    }

    try {
      const resolvedAddress = (selectedAddressId === 'custom' ? customAddress : address) || address;

      const order = await createOrder({
        products: items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          name: item.name
        })),
        address: resolvedAddress,
        paymentMethod: paymentMethod.toUpperCase(),
        couponCode: appliedCoupon || undefined,
      });

      if (paymentMethod === 'cod') {
        setConfirmedSummary({
          itemSubtotal: subtotal,
          deliveryFee,
          gstAmount: Math.round(tax),
          couponDiscount,
          grandTotal: Math.round(finalTotal),
        });
        setOrderId(order.id);
        setIsSuccess(true);
        clear();
        return;
      }

      // Razorpay Flow
      const rzpOrderData = await createPaymentOrder(order.id);

      // If mock order or Razorpay SDK is unavailable, auto-verify for seamless test payment
      if (rzpOrderData.razorpayOrderId.startsWith('order_mock_') || !(window as any).Razorpay) {
        await verifyPayment({
          razorpay_order_id: rzpOrderData.razorpayOrderId,
          razorpay_payment_id: 'pay_mock_' + Math.random().toString(36).substring(2, 10),
          razorpay_signature: 'sig_mock_verified',
          orderId: order.id
        });
        setConfirmedSummary({
          itemSubtotal: subtotal,
          deliveryFee,
          gstAmount: Math.round(tax),
          couponDiscount,
          grandTotal: Math.round(finalTotal),
        });
        setOrderId(order.id);
        setIsSuccess(true);
        clear();
        return;
      }

      const options = {
        key: rzpOrderData.keyId,
        amount: rzpOrderData.amount,
        currency: rzpOrderData.currency,
        name: 'DrinkIt',
        description: 'Order Payment',
        order_id: rzpOrderData.razorpayOrderId,
        handler: async function (response: any) {
          try {
            await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: order.id
            });
            setConfirmedSummary({
              itemSubtotal: subtotal,
              deliveryFee,
              gstAmount: Math.round(tax),
              couponDiscount,
              grandTotal: Math.round(finalTotal),
            });
            setOrderId(order.id);
            setIsSuccess(true);
            clear();
          } catch (verifyError) {
            console.error('Payment verification failed', verifyError);
            alert('Payment verification failed. Please contact support.');
            router.push(`/profile/orders/${order.id}`);
          }
        },
        prefill: {
          name: user?.name,
          email: user?.email,
          contact: user?.phone
        },
        theme: {
          color: '#10b981'
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        console.error('Payment failed', response.error);
        alert('Payment failed: ' + response.error.description);
        router.push(`/profile/orders/${order.id}`);
      });
      rzp.open();
    } catch (error: any) {
      console.error('Failed to create order', error);
      const status = error.response?.status;
      const message = error.response?.data?.error || error.response?.data?.message || error.message;

      if (status === 403 && (message?.includes('Age verification') || message?.includes('21') || message?.includes('verified'))) {
        setShowAadhaarModal(true);
      } else {
        alert(message || 'Failed to place order. Please try again.');
      }
    }
  };

  if (isSuccess) {
    return (
      <div className="container mx-auto px-4 py-16 md:py-24 text-center flex flex-col items-center font-sans">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30">
          <CheckCircle2 className="h-12 w-12 text-emerald-500" />
        </div>
        <h1 className="text-3xl font-extrabold mb-2 text-foreground">Order Confirmed!</h1>
        <p className="text-muted-foreground mb-6 text-base sm:text-lg">
          Thank you for your purchase. Your order #{orderId.slice(-6).toUpperCase()} is being prepared.
        </p>

        {confirmedSummary && (
          <Card className="w-full max-w-md mb-8 text-left bg-white dark:bg-[#111827] border-slate-200 dark:border-white/10">
            <CardContent className="p-5 space-y-2.5 text-sm">
              <h3 className="font-bold text-foreground mb-2">Bill Summary</h3>
              <div className="flex justify-between text-muted-foreground">
                <span>Item Total</span>
                <span className="font-semibold text-foreground tabular-nums">
                  ₹{confirmedSummary.itemSubtotal.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Delivery Fee</span>
                <span className="font-semibold text-foreground tabular-nums">
                  ₹{confirmedSummary.deliveryFee}
                </span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>GST (5%)</span>
                <span className="font-semibold text-foreground tabular-nums">
                  ₹{confirmedSummary.gstAmount.toLocaleString('en-IN')}
                </span>
              </div>
              {confirmedSummary.couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Coupon Discount</span>
                  <span className="font-semibold tabular-nums">
                    -₹{confirmedSummary.couponDiscount.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              <div className="border-t border-dashed border-slate-200 dark:border-white/10 pt-2.5 flex justify-between font-extrabold text-base text-foreground">
                <span>Total Paid</span>
                <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                  ₹{confirmedSummary.grandTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-4">
          <Button variant="outline" onClick={() => router.push('/products')}>Continue Shopping</Button>
          <Button onClick={() => router.push(`/profile/orders/${orderId}`)}>Track Order</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 lg:py-12 max-w-5xl">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <AadhaarAgeGateModal
        isOpen={showAadhaarModal}
        onClose={() => setShowAadhaarModal(false)}
        onSuccess={() => {
          setShowAadhaarModal(false);
          handlePlaceOrder();
        }}
      />
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>

      {/* Stepper */}
      <div className="mb-8 flex items-center justify-between relative">
        <div className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 bg-muted -z-10 rounded-full" />
        <div
          className="absolute left-0 top-1/2 h-1 -translate-y-1/2 bg-primary -z-10 rounded-full transition-all duration-300"
          style={{ width: `${(currentStep / 2) * 100}%` }}
        />

        {steps.map((step, index) => {
          const isActive = index === currentStep;
          const isCompleted = index < currentStep;

          return (
            <div key={step} className="flex flex-col items-center gap-2 bg-background px-4">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 font-bold transition-colors ${isActive || isCompleted
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-muted bg-background text-muted-foreground'
                  }`}
              >
                {isCompleted ? <CheckCircle2 className="h-6 w-6" /> : index + 1}
              </div>
              <span className={`text-sm font-medium ${isActive || isCompleted ? 'text-foreground' : 'text-muted-foreground'}`}>
                {step}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Main Content Area */}
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {currentStep === 0 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <Card>
                  <CardContent className="p-6 space-y-6">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xl font-semibold flex items-center gap-2">
                        <MapPin className="h-5 w-5 text-primary" />
                        Delivery Address
                      </h2>
                      <Link
                        href="/profile/addresses"
                        className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        Manage Addresses
                      </Link>
                    </div>

                    {/* User's existing saved addresses */}
                    <div className="space-y-4">
                      <div className="space-y-3">
                        {savedAddresses.map((addr: SavedAddressItem) => {
                          const isSelected = selectedAddressId === addr.id;
                          return (
                            <div
                              key={addr.id}
                              onClick={() => handleSelectSavedAddress(addr)}
                              className={`rounded-xl border p-4 flex gap-4 cursor-pointer transition-all duration-200 ${isSelected
                                ? 'border-emerald-600 bg-emerald-500/5 ring-1 ring-emerald-600 shadow-sm'
                                : 'border-border hover:border-emerald-500/50 hover:bg-muted/40'
                                }`}
                            >
                              <MapPinned className={`h-6 w-6 shrink-0 transition-colors ${isSelected ? 'text-emerald-600' : 'text-muted-foreground'
                                }`} />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="font-semibold text-sm">{addr.name}</p>
                                  {addr.isDefault && (
                                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                                      Default
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                  {addr.address}
                                </p>
                                {addr.phone && (
                                  <p className="text-xs text-muted-foreground mt-1 font-mono">{addr.phone}</p>
                                )}
                              </div>
                              <div className="ml-auto shrink-0 flex items-center">
                                {isSelected ? (
                                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                ) : (
                                  <div className="h-5 w-5 rounded-full border-2 border-muted-foreground/30 hover:border-emerald-500" />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="relative my-4">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-background px-3 text-muted-foreground font-medium">Or add new address</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Input
                          placeholder="Enter complete address (House/Flat No., Street, Landmark, City, PIN)"
                          value={customAddress}
                          onChange={(e) => handleCustomAddressChange(e.target.value)}
                          className={selectedAddressId === 'custom' ? 'border-emerald-600 ring-1 ring-emerald-600' : ''}
                        />
                        {addressError && (
                          <p className="text-xs text-destructive mt-1 font-medium">{addressError}</p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex justify-end">
                  <Button size="lg" onClick={handleNext} disabled={currentStep === 0 && !isAddressValid}>
                    Continue to Payment
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {currentStep === 1 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <Card>
                  <CardContent className="p-6 space-y-6">
                    <h2 className="text-xl font-semibold flex items-center gap-2">
                      <CreditCard className="h-5 w-5 text-primary" />
                      Payment Method
                    </h2>

                    <div className="space-y-3">
                      {[
                        { id: 'card', label: 'Credit / Debit Card', icon: CreditCard },
                        { id: 'upi', label: 'UPI / Google Pay', icon: CheckCircle2 },
                        { id: 'cod', label: 'Cash on Delivery', icon: CircleDollarSign },
                      ].map((method) => {
                        const Icon = method.icon;
                        return (
                          <div
                            key={method.id}
                            onClick={() => setPaymentMethod(method.id as any)}
                            className={`flex items-center gap-4 rounded-xl border p-4 cursor-pointer transition-all ${paymentMethod === method.id
                              ? 'border-primary bg-primary/5 ring-1 ring-primary'
                              : 'hover:bg-muted'
                              }`}
                          >
                            <div className={`flex h-5 w-5 items-center justify-center rounded-full border ${paymentMethod === method.id ? 'border-primary' : 'border-muted-foreground'}`}>
                              {paymentMethod === method.id && <div className="h-3 w-3 rounded-full bg-primary" />}
                            </div>
                            <Icon className={`h-5 w-5 ${paymentMethod === method.id ? 'text-primary' : 'text-muted-foreground'}`} />
                            <span className="font-medium">{method.label}</span>
                          </div>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>

                <div className="flex justify-between">
                  <Button variant="outline" size="lg" onClick={handleBack}>
                    Back
                  </Button>
                  <Button size="lg" onClick={handleNext}>
                    Review Order
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <Card>
                  <CardContent className="p-6 space-y-6">
                    <h2 className="text-xl font-semibold mb-4">Review Your Order</h2>

                    {/* Items List */}
                    <div className="space-y-4">
                      {items.map(item => (
                        <div key={item.productId} className="flex gap-4 border-b pb-4 last:border-0 last:pb-0">
                          <div className="h-16 w-16 rounded-lg bg-muted overflow-hidden shrink-0 border">
                            <img src={item.image} alt={item.name} onError={handleImageError} className="h-full w-full object-cover" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium text-sm line-clamp-1">{item.name}</h4>
                            <p className="text-xs text-muted-foreground mt-1">Qty: {item.quantity}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-sm">₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl bg-muted/50 p-4 mt-6">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-sm font-medium">Delivering to:</span>
                        <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setCurrentStep(0)}>Change</Button>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {address || '123, Tech Park, Cyber City, Bangalore - 560001'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-muted/50 p-4">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-sm font-medium">Paying via:</span>
                        <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setCurrentStep(1)}>Change</Button>
                      </div>
                      <p className="text-sm text-muted-foreground capitalize">
                        {paymentMethod === 'cod' ? 'Cash on Delivery' : paymentMethod === 'upi' ? 'UPI' : 'Credit / Debit Card'}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex justify-between">
                  <Button variant="outline" size="lg" onClick={handleBack} disabled={isPending}>
                    Back
                  </Button>
                  <Button size="lg" onClick={handlePlaceOrder} isLoading={isPending}>
                    Place Order & Pay ₹{Math.round(finalTotal).toLocaleString('en-IN')}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Side Order Summary */}
        <div className="lg:col-span-1">
          <Card className="sticky top-24 shadow-soft-md">
            <CardContent className="p-6">
              <h3 className="font-bold text-lg mb-5">Bill Summary</h3>

              <div className="space-y-3.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Item Total ({items.length})</span>
                  <span className="font-semibold tabular-nums">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery Fee</span>
                  <span className="font-semibold tabular-nums">₹{deliveryFee}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">GST (5%)</span>
                  <span className="font-semibold tabular-nums">₹{Math.round(tax).toLocaleString('en-IN')}</span>
                </div>

                {savings > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Product Discount</span>
                    <span className="font-medium tabular-nums">-₹{savings.toLocaleString('en-IN')}</span>
                  </div>
                )}

                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 pb-4 border-b border-dashed">
                    <span>Coupon Discount ({appliedCoupon})</span>
                    <span className="font-medium tabular-nums">-₹{couponDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}

                {!couponDiscount && <div className="border-b border-dashed pb-4" />}

                <div className="flex justify-between text-base font-extrabold pt-2">
                  <span>Grand Total</span>
                  <span className="tabular-nums">₹{Math.round(finalTotal).toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Promo Code Section */}
              <div className="mt-6">
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter Promo Code"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value);
                      setCouponError('');
                    }}
                    disabled={!!appliedCoupon || isApplyingCoupon}
                  />
                  {appliedCoupon ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        clearCoupon();
                        setCouponInput('');
                      }}
                    >
                      Remove
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      isLoading={isApplyingCoupon}
                      onClick={async () => {
                        if (!couponInput) return;
                        setIsApplyingCoupon(true);
                        setCouponError('');
                        try {
                          const res = await couponService.applyCoupon(couponInput, subtotal);
                          setCoupon(res.data.couponCode, res.data.discountAmount);
                        } catch (error: any) {
                          setCouponError(error?.response?.data?.error || 'Invalid coupon');
                        } finally {
                          setIsApplyingCoupon(false);
                        }
                      }}
                    >
                      Apply
                    </Button>
                  )}
                </div>
                {couponError && <p className="text-destructive text-xs mt-2">{couponError}</p>}
                {appliedCoupon && <p className="text-emerald-600 text-xs mt-2 font-medium">Coupon Applied!</p>}
              </div>

              {(savings > 0 || couponDiscount > 0) && (
                <div className="mt-6 rounded-lg bg-emerald-50 p-3 text-center text-sm font-medium text-emerald-700 border border-emerald-100">
                  You will save ₹{(savings + couponDiscount).toLocaleString('en-IN')} on this order!
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
