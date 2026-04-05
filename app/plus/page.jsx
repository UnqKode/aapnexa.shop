"use client";
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

export default function PlusZone() {
  return (
    <div className="min-h-screen flex flex-col bg-[#020617] text-white">
      <Navbar />
      
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-20 text-center">
        <div style={{ animation: 'fadeUp 0.8s ease' }}>
          <div className="inline-block px-4 py-1.5 mb-8 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-bold tracking-wider uppercase">
             Exclusive Member Access
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tight leading-tight">
            Aapnexa <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-500">Plus Zone</span>
          </h1>
          <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto leading-relaxed">
            Welcome to the elite tier of shopping. Unlock premium benefits, early access, and exclusive rewards designed just for you.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mt-12 mb-20 text-left">
          {[
            { title: 'Free Fast Delivery', desc: 'Unlimited free shipping on all orders with zero minimum value.', icon: 'truck-fast' },
            { title: 'Early Sale Access', desc: 'Get access to Mega Sales 24 hours before everyone else.', icon: 'clock' },
            { title: 'Plus Coins', desc: 'Earn 2x coins on every purchase and redeem them for discounts.', icon: 'coins' }
          ].map((feat, i) => (
            <div key={i} className="p-8 rounded-3xl bg-white/5 border border-white/10 hover:border-blue-500/30 transition-all duration-300 group">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <i className={`fa-solid fa-${feat.icon} text-blue-400 text-2xl`}></i>
              </div>
              <h3 className="text-xl font-bold mb-3">{feat.title}</h3>
              <p className="text-slate-400 leading-relaxed text-sm">{feat.desc}</p>
            </div>
          ))}
        </div>

        <div className="p-12 rounded-[40px] bg-gradient-to-br from-blue-600 to-indigo-700 relative overflow-hidden">
           <div className="relative z-10">
             <h2 className="text-3xl font-black mb-4">Become a Plus Member</h2>
             <p className="text-blue-100 mb-8 max-w-lg mx-auto">Plus membership is currently available by invitation only for our top customers.</p>
             <Link href="/" className="inline-block px-10 py-4 bg-white text-blue-600 rounded-full font-black hover:shadow-2xl transition-all hover:scale-105 active:scale-95">
                BACK TO SHOPPING
             </Link>
           </div>
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
           <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-400/20 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl"></div>
        </div>
      </main>

      <Footer />

      <style jsx>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
