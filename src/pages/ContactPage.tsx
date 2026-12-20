import React, { useState } from 'react';
import { Check, Mail, Send } from 'lucide-react';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('İçerik Önerisi');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorText, setErrorText] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus('idle');
    setErrorText('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Mesajınız gönderilemedi.');
      }
      setStatus('success');
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setErrorText(err instanceof Error ? err.message : 'Bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 dark:text-white">
          İletişim
        </h1>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          Öneri, teknik geri bildirim veya telif hakkı bildirimleri için bize yazabilirsiniz.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="md:col-span-8 rounded-2xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/8 p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-1.5">
                Ad Soyad
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Adınız"
                className="w-full h-11 px-3.5 rounded-xl bg-black/5 dark:bg-[#0b0d10] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-1.5">
                E-posta
              </label>
              <input
                type="email"
                required
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@eposta.com"
                className="w-full h-11 px-3.5 rounded-xl bg-black/5 dark:bg-[#0b0d10] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-1.5">
              Konu
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-black/5 dark:bg-[#0b0d10] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935]"
            >
              <option value="İçerik Önerisi">İçerik Önerisi</option>
              <option value="Hata Bildirimi">Hata Bildirimi</option>
              <option value="Telif Bildirimi">Telif Bildirimi</option>
              <option value="Diğer">Diğer</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-800 dark:text-neutral-200 mb-1.5">
              Mesajınız
            </label>
            <textarea
              required
              rows={5}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Mesajınızı buraya yazın..."
              className="w-full p-3.5 rounded-xl bg-black/5 dark:bg-[#0b0d10] border border-black/10 dark:border-white/10 text-sm text-neutral-900 dark:text-white outline-none focus:border-[#e53935] resize-none"
            />
          </div>

          {status === 'success' && (
            <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
              <Check className="w-4 h-4" />
              <span>Mesajınız başarıyla iletildi. En kısa sürede dönüş yapılacaktır.</span>
            </div>
          )}

          {status === 'error' && (
            <p className="text-sm text-rose-600 dark:text-rose-400">{errorText}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#e53935] hover:bg-[#f04a46] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Gönderiliyor...' : 'Mesaj Gönder'}</span>
          </button>
        </form>

        <aside className="md:col-span-4 rounded-2xl bg-white dark:bg-[#13161c] border border-black/8 dark:border-white/8 p-6 space-y-4 h-fit">
          <div className="w-10 h-10 rounded-xl bg-[#e53935]/12 text-[#e53935] flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-bold text-neutral-900 dark:text-white">
            Doğrudan İletişim
          </h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
            Telif hakkı talepleri veya platformla ilgili sorularınız için form üzerinden bize
            ulaşabilirsiniz.
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-500 pt-2 border-t border-black/6 dark:border-white/8">
            E-posta bildirimleri için sunucu tarafında <span className="font-medium">WEB3FORMS_ACCESS_KEY</span> yapılandırılabilir.
          </p>
        </aside>
      </div>
    </div>
  );
}
