import React from 'react';

const BrandLogo = ({ className = 'h-10 w-10'}) => {
  const image = (
    <img
      src="/policymate_logo.png"
      alt="Policy Mate logo"
      className={className}
    />
  );
  return image;
};

export default BrandLogo;