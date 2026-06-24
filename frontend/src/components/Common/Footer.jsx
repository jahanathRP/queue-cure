import React from 'react';

const Footer = () => {
  return (
    <footer className="w-full bg-slate-900 text-slate-400 py-8 mt-auto border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm">
        <p className="font-semibold text-slate-300">
          Smart Clinic Queue Management System &copy; {new Date().getFullYear()}
        </p>
        <p className="mt-2 text-slate-500">
          Empowering clinics and patients with live queue positions and smart waiting algorithms.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
