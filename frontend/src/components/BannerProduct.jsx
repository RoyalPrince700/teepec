import React, { useEffect, useState } from 'react';
import { FaAngleRight, FaAngleLeft, FaBagShopping, FaTags } from 'react-icons/fa6';

const desktopSlides = [
  { id: 'featured', Icon: FaBagShopping, label: 'Featured Collection' },
  { id: 'deals', Icon: FaTags, label: 'Hot Deals' },
];

const mobileSlides = [
  { id: 'mobile-featured', Icon: FaBagShopping, label: 'Shop Teepec' },
  { id: 'mobile-deals', Icon: FaTags, label: 'New Arrivals' },
];

const BannerSlide = ({ Icon, label }) => (
  <div className="flex h-full w-full min-w-full min-h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-800 to-slate-950 text-white">
    <Icon className="text-orange-400" size={72} aria-hidden />
    <p className="text-sm font-semibold uppercase tracking-widest">{label}</p>
  </div>
);

const BannerProduct = () => {
  const [currrentImage, setCurrentImage] = useState(0);

  const nextImage = (slideCount) => {
    if (slideCount - 1 > currrentImage) {
      setCurrentImage((prev) => prev + 1);
    }
  };

  const previousImage = () => {
    if (currrentImage !== 0) {
      setCurrentImage((prev) => prev - 1);
    }
  };

  useEffect(() => {
    const interval = setInterval(() => {
      if (desktopSlides.length - 1 > currrentImage) {
        nextImage(desktopSlides.length);
      } else {
        setCurrentImage(0);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [currrentImage]);

  return (
    <div className="px-1 lg:mt-[95px] mt-[93px]">
      <div className="h-[160px] sm:h-56 md:h-72 w-full bg-slate-200 relative">
        <div className="absolute z-10 w-full h-full md:flex items-center hidden">
          <div className="flex justify-between w-full px-2">
            <button onClick={previousImage} className="bg-slate-950 text-white p-2 hover:bg-orange-600 transition-colors">
              <FaAngleLeft className="h-6 w-6" />
            </button>
            <button onClick={() => nextImage(desktopSlides.length)} className="bg-slate-950 text-white p-2 hover:bg-orange-600 transition-colors">
              <FaAngleRight className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Desktop and Tablet Version */}
        <div className="hidden md:flex h-full w-full overflow-hidden border-2 border-slate-900">
          {desktopSlides.map((slide) => (
            <div
              className="h-full w-full min-w-full min-h-full transition-all duration-700"
              key={slide.id}
              style={{ transform: `translateX(-${currrentImage * 100}%)` }}
            >
              <BannerSlide Icon={slide.Icon} label={slide.label} />
            </div>
          ))}
        </div>

        {/* Mobile Version */}
        <div className="flex h-[170px] w-full overflow-hidden md:hidden border-2 border-slate-900">
          {mobileSlides.map((slide) => (
            <div
              className="h-full w-full min-w-full min-h-full transition-all duration-700"
              key={slide.id}
              style={{ transform: `translateX(-${currrentImage * 100}%)` }}
            >
              <BannerSlide Icon={slide.Icon} label={slide.label} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BannerProduct;
