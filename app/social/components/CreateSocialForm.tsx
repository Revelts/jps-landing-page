'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Container } from '@/components/ui/Container';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, ImagePlus, CheckCircle } from 'lucide-react';
import Link from 'next/link';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface CreateSocialFormProps {
  user: User;
}

export default function CreateSocialForm({ user }: CreateSocialFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    venue: '',
    location: '',
    event_date: today,
    event_time: '',
    total_spots: '',
    price: '',
    description: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setMessage({
        type: 'error',
        text: 'Invalid file type. Only JPEG, PNG, and WebP are allowed.',
      });
      setTimeout(() => setMessage(null), 4000);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'File too large. Maximum size is 5MB.' });
      setTimeout(() => setMessage(null), 4000);
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
    setMessage(null);
  };

  const uploadImage = async (file: File): Promise<string> => {
    const data = new FormData();
    data.append('file', file);

    const response = await fetch('/api/upload', { method: 'POST', body: data });
    const result = await response.json();

    if (!result.success) throw new Error(result.message || 'Upload failed');
    return result.url;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!imageFile) {
      setMessage({ type: 'error', text: 'Please upload a booking proof photo.' });
      setTimeout(() => setMessage(null), 4000);
      return;
    }

    if (
      !form.venue.trim() ||
      !form.location.trim() ||
      !form.event_date ||
      !form.event_time ||
      !form.total_spots ||
      form.price === ''
    ) {
      setMessage({ type: 'error', text: 'Please fill in all required fields.' });
      setTimeout(() => setMessage(null), 4000);
      return;
    }

    setIsSubmitting(true);

    try {
      // Step 1: Upload image
      const bookingProofUrl = await uploadImage(imageFile);

      // Step 2: Create social
      const response = await fetch('/api/socials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          venue: form.venue,
          location: form.location,
          event_date: form.event_date,
          event_time: form.event_time,
          total_spots: Number(form.total_spots),
          price: Number(form.price),
          description: form.description || null,
          booking_proof_url: bookingProofUrl,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setMessage({ type: 'success', text: 'Social meet posted successfully!' });
        setTimeout(() => router.push('/social'), 1500);
      } else {
        setMessage({ type: 'error', text: data.message || 'Failed to post social meet' });
        setTimeout(() => setMessage(null), 5000);
      }
    } catch (error: unknown) {
      const msg =
        error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      setMessage({ type: 'error', text: msg });
      setTimeout(() => setMessage(null), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 rounded-lg bg-surface/50 border border-secondary/20 text-text-primary placeholder-text-tertiary focus:outline-none focus:ring-2 focus:ring-secondary/50 transition-all';
  const labelClass = 'block mb-2 text-sm font-semibold text-text-primary';

  return (
    <Container size="md" className="py-8 sm:py-12 lg:py-16">
      {/* Back Link */}
      <div className="mb-6">
        <Link
          href="/social"
          className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-secondary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Socials
        </Link>
      </div>

      {/* Header */}
      <div className="mb-8 sm:mb-10">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-text-primary">
          Host a Table
        </h1>
        <p className="text-text-secondary mt-2">
          Hosting as <span className="font-bold text-text-primary">{user.name}</span>
        </p>
        <div className="mt-3 flex items-center gap-2 text-sm text-text-tertiary">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          <span>
            Logged in as <strong>{user.name}</strong>
          </span>
        </div>
      </div>

      {/* Message */}
      {message && (
        <Card
          className={`mb-6 p-4 border-2 ${
            message.type === 'success'
              ? 'border-green-500/50 bg-green-500/10'
              : 'border-red-500/50 bg-red-500/10'
          }`}
        >
          <p
            className={`text-center font-semibold flex items-center justify-center gap-2 ${
              message.type === 'success' ? 'text-green-400' : 'text-red-400'
            }`}
          >
            {message.type === 'success' && <CheckCircle className="w-4 h-4" />}
            {message.text}
          </p>
        </Card>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card padding="lg">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* Venue */}
            <div className="md:col-span-2">
              <label className={labelClass}>Venue</label>
              <input
                type="text"
                name="venue"
                value={form.venue}
                onChange={handleChange}
                placeholder="e.g. Lucy in the Sky"
                required
                className={inputClass}
              />
            </div>

            {/* Location */}
            <div className="md:col-span-2">
              <label className={labelClass}>Location</label>
              <input
                type="text"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. SCBD, South Jakarta"
                required
                className={inputClass}
              />
            </div>

            {/* Date */}
            <div>
              <label className={labelClass}>Date</label>
              <input
                type="date"
                name="event_date"
                value={form.event_date}
                onChange={handleChange}
                min={today}
                required
                className={inputClass}
              />
            </div>

            {/* Time */}
            <div>
              <label className={labelClass}>Time</label>
              <input
                type="time"
                name="event_time"
                value={form.event_time}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>

            {/* Total Spots */}
            <div>
              <label className={labelClass}>Total Spots</label>
              <input
                type="number"
                name="total_spots"
                value={form.total_spots}
                onChange={handleChange}
                placeholder="e.g. 8"
                min={1}
                required
                className={inputClass}
              />
            </div>

            {/* Price */}
            <div>
              <label className={labelClass}>Price (IDR)</label>
              <input
                type="number"
                name="price"
                value={form.price}
                onChange={handleChange}
                placeholder="e.g. 250000"
                min={0}
                required
                className={inputClass}
              />
            </div>

            {/* Description */}
            <div className="md:col-span-2">
              <label className={labelClass}>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Tell people about your meet..."
                rows={4}
                className={inputClass}
                style={{ resize: 'vertical' }}
              />
            </div>

            {/* Booking Proof Photo */}
            <div className="md:col-span-2">
              <label className={labelClass}>
                Booking Proof Photo <span className="text-red-500">*</span>
              </label>
              <p className="text-xs text-text-tertiary mb-3">
                Upload a photo showing your table reservation
              </p>

              {/* Upload Area */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`relative cursor-pointer rounded-xl border-2 border-dashed transition-all duration-200 ${
                  imagePreview
                    ? 'border-secondary/40 bg-secondary/5'
                    : 'border-secondary/20 bg-surface/30 hover:border-secondary/40 hover:bg-surface/50'
                }`}
              >
                {imagePreview ? (
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-48 object-cover rounded-xl"
                    />
                    <div className="absolute inset-0 bg-black/40 rounded-xl flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                      <p className="text-white text-sm font-medium">Click to change photo</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 px-4">
                    <ImagePlus className="w-10 h-10 text-text-tertiary mb-3" />
                    <p className="text-sm text-text-tertiary font-medium">Tap to upload photo</p>
                    <p className="text-xs text-text-tertiary mt-1">JPEG, PNG, WebP — max 5MB</p>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        </Card>

        {/* Submit */}
        <Button type="submit" disabled={isSubmitting} className="w-full py-4 text-base font-bold">
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Posting...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <CheckCircle className="w-5 h-5" />
              Post Social Meet
            </span>
          )}
        </Button>
      </form>
    </Container>
  );
}
