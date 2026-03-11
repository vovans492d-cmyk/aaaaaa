import React, { useState } from 'react';
import type { FileEntry } from '../types';

interface FileExplorerProps {
  files: FileEntry[];
  currentPath: string;
  onFileClick: (file: FileEntry) => void;
  onUpload: () => void;
  onBack: () => void;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  files,
  currentPath,
  onFileClick,
  onUpload,
  onBack,
}) => {
  const [showUpload, setShowUpload] = useState(false);

  const handleUploadClick = () => {
    setShowUpload(true);
  };

  const handleUploadClose = () => {
    setShowUpload(false);
  };

  const handleLocalFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      console.log('Selected local file:', file.name);
    } catch (error) {
      console.error('Error uploading local file:', error);
    } finally {
      event.target.value = '';
      setShowUpload(false);
    }
  };

  return (
    <div className="bg-gray-200 p-4 rounded-lg border-2 border-gray-500">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold">Проводник</h3>
        <div className="flex gap-2">
          <button 
            onClick={onBack}
            disabled={currentPath === ''}
            className="px-3 py-1 text-sm text-black bg-gray-300 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white disabled:opacity-50"
          >
            Назад
          </button>
          <button 
            onClick={handleUploadClick}
            className="px-3 py-1 text-sm text-black bg-green-500 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-green-600"
          >
            Загрузить файл
          </button>
          <button 
            onClick={onUpload}
            className="px-3 py-1 text-sm text-black bg-blue-500 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-blue-600"
          >
            Загрузить с сервера
          </button>
        </div>
      </div>

      {showUpload && (
        <div className="bg-white p-4 rounded-lg border-2 border-gray-500 mb-3">
          <h4 className="font-bold mb-2">Загрузить файл с компьютера</h4>
          <input 
            type="file"
            onChange={handleLocalFileSelect}
            className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
          />
          <button 
            onClick={handleUploadClose}
            className="mt-2 px-3 py-1 text-sm text-black bg-red-500 border-2 border-t-white border-l-white border-r-gray-500 border-b-gray-500 active:border-t-gray-500 active:border-l-gray-500 active:border-r-white active:border-b-white hover:bg-red-600"
          >
            Отменить
          </button>
        </div>
      )}

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {files.map((file) => (
          <div
            key={file.path}
            onClick={() => onFileClick(file)}
            className="p-3 bg-white rounded-lg border-2 border-gray-300 hover:bg-gray-50 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`text-2xl ${file.isDirectory ? 'text-blue-500' : 'text-gray-600'}`}>
                  {file.isDirectory ? '📁' : '📄'}
                </span>
                <span className="font-medium">{file.name}</span>
              </div>
            </div>
            {file.isDirectory && (
              <div className="ml-6 text-xs text-gray-600">
                Папка
              </div>
            )}
          </div>
        ))}
      </div>

      {files.length === 0 && (
        <div className="text-center text-gray-500 py-8">
          <p>Папка пуста</p>
        </div>
      )}
    </div>
  );
};