import React from 'react';

const Unlock = ({ color = '#ED5392' }: { color?: string }) => {
  return (
    <svg
      width='19'
      height='19'
      viewBox='0 0 19 19'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
    >
      <g clip-path='url(#clip0_60_3803)'>
        <path
          d='M6.13715 11.8882L3.7969 9.51103C3.07063 8.77497 2.67719 7.76244 2.69299 6.67002C2.70878 5.5776 3.13267 4.48321 3.88236 3.59932C4.63206 2.71543 5.65407 2.1051 6.75001 1.8868C7.84594 1.6685 8.9376 1.85781 9.81307 2.41798'
          stroke={color}
          stroke-width='2.08487'
          stroke-linecap='round'
          stroke-linejoin='round'
        />
        <path
          d='M3.18307 14.0948C2.58541 13.2634 2.87104 12.0948 3.78482 11.6328L14.0543 6.44079C14.8443 6.04139 15.8087 6.3287 16.2513 7.09531L18.3812 10.7844C18.8417 11.5822 18.5684 12.6022 17.7707 13.0628L8.24457 18.5627C7.50249 18.9912 6.55649 18.7876 6.05633 18.0918L3.18307 14.0948Z'
          fill={color}
        />
      </g>
      <defs>
        <clipPath id='clip0_60_3803'>
          <rect width='19' height='19' fill='white' />
        </clipPath>
      </defs>
    </svg>
  );
};

export default Unlock;
