'use client';

import { imageLoader } from '@/lib/utils';
import { Copy } from 'lucide-react';
import Image from 'next/image';
import { useState, useEffect } from 'react';

export default function Check() {
  const [teddies, setTeddies] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [selectedTeddies, setSelectedTeddies] = useState<string[]>([]);
  const totalTeddies = 10000;
  const totalPages = Math.ceil(totalTeddies / pageSize);

  useEffect(() => {
    const fetchTeddies = async () => {
      const response = await fetch(
        `https://api-teddiespltfm.avrean.net/api/nfts?page=${currentPage}&pageSize=${pageSize}`
      );
      const data = await response.json();
      setTeddies(data.documents);
    };

    fetchTeddies();
  }, [currentPage, pageSize]); // Dipendenze aggiornate per includere pageSize

  const nextPage = () => {
    setCurrentPage(current => (current < totalPages ? current + 1 : current));
  };

  const prevPage = () => {
    setCurrentPage(current => (current > 1 ? current - 1 : 1));
  };

  const jumpToPage = (event: any) => {
    const page = parseInt(event.target.value);
    setCurrentPage(page > 0 && page <= totalPages ? page : currentPage);
  };

  const handlePageSizeChange = (event: any) => {
    setPageSize(parseInt(event.target.value));
    setCurrentPage(1); // Resetta la pagina corrente a 1 quando il pageSize cambia
  };

  const handleTeddyClick = (teddyName: string) => {
    setSelectedTeddies(prevTeddies => {
      if (prevTeddies.includes(teddyName)) {
        return prevTeddies.filter(name => name !== teddyName);
      } else {
        return [...prevTeddies, teddyName];
      }
    });
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedTeddies.join('\n'));
  };

  return (
    <main className='min-h-screen relative pb-20'>
      <div className='flex center gap-4 flex-wrap pt-40'>
        {teddies?.map((teddy: any) => (
          <div
            key={teddy.id}
            className='w-32 h-32 aspect-square relative group'
            style={{
              background: `#${teddy.backgroundColor}`,
              opacity: selectedTeddies.includes(teddy.name) ? '0.3' : '1',
            }}
          >
            <Image
              src={teddy.imageUrl}
              alt={teddy.name}
              width={500}
              height={500}
              loader={imageLoader}
              className='w-full h-full absolute top-0 left-0 object-cover'
              onClick={() => handleTeddyClick(teddy.name)}
            />
            <p className='text-center text-sm relative z-10 font-bold opacity-0 group-hover:opacity-100 transition-all'>
              {teddy.name}
            </p>
            <p className='text-center text-sm relative z-10 font-bold opacity-0 group-hover:opacity-100 transition-all'>
              {teddy.mint}
            </p>
          </div>
        ))}
      </div>
      <div className='flex justify-center items-center gap-4 my-4'>
        <button
          onClick={prevPage}
          className='px-4 py-2 text-black bg-primary bg-blue-500 rounded font-bold'
        >
          Previous
        </button>
        <span className='text-sm'>
          Page {currentPage} of {totalPages}
        </span>
        <button
          onClick={nextPage}
          className='px-4 py-2 text-black bg-primary bg-blue-500 rounded font-bold'
        >
          Next
        </button>
      </div>
      <div className='flex justify-center gap-4'>
        <input
          type='number'
          value={currentPage}
          onChange={jumpToPage}
          className='px-2 py-1 border rounded'
        />
        <select
          onChange={handlePageSizeChange}
          value={pageSize}
          className='px-2 py-1 border rounded'
        >
          <option value='20'>20</option>
          <option value='50'>50</option>
          <option value='100'>100</option>
          <option value='200'>200</option>
        </select>
      </div>

      <div className='flex center mt-12 flex-col gap-2'>
        <div
          className='w-12 aspect-square bg-primary flex center rounded-md cursor-pointer hover:bg-primary/80'
          onClick={handleCopy}
        >
          <Copy />
        </div>
        <div
          className='bg-primary text-black flex flex-col px-10 py-6 rounded-xl max-h-[300px] overflow-y-scroll'
          data-lenis-prevent
        >
          {selectedTeddies.map((teddy, index) => (
            <p className='text-sm' key={index}>
              {teddy}
            </p>
          ))}
        </div>
      </div>
    </main>
  );
}
