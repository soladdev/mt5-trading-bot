import React, { ReactElement } from 'react';

const IconButton = ({
  onClick,
  icon,
  className,
}: {
  onClick?: any;
  icon: ReactElement;
  className?: string;
}) => {
  return (
    <div
      onClick={onClick}
      className={`${className} w-[64px] aspect-square rounded-xl flex center bg-primary hover:bg-primary/90 shadow-[4px_7px_0px_0px_rgba(51,51,51,1)] hover:shadow-[3px_5px_0px_0px_rgba(51,51,51,1)] transition-all group`}
    >
      {icon}
    </div>
  );
};

export default IconButton;
