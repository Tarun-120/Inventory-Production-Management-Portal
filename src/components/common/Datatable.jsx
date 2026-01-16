
"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";

export const DataTable = ({
  columns,
  data,
  onRowClick,
  searchTerm = "",
  itemMatchesSearch = () => true,
  renderCustomCell,
  extractNumericValue = (value) => {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'number') return value;
    const strValue = value.toString();
    const matches = strValue.match(/[-+]?[0-9]*\.?[0-9]+/);
    return matches ? parseFloat(matches[0]) : 0;
  },
  uniqueIdField = "id",
  emptyMessage = "No data found",
  pageNumber = 1,
  pageSize = 10,
  totalPages = 1,
  totalCount = 0,
  onPageChange,
  isLoading = false
}) => {
  const [displayData, setDisplayData] = useState([]);
  const [isMobile, setIsMobile] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  const [pageInput, setPageInput] = useState(pageNumber);

  // Update page input when pageNumber changes
  useEffect(() => {
    setPageInput(pageNumber);
  }, [pageNumber]);

  // Check for mobile view
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (data && Array.isArray(data)) {
      const dataWithUniqueIds = data.map((item, index) => ({
        ...item,
        _uniqueId: item[uniqueIdField] || `item-${index}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      }));
      setDisplayData(dataWithUniqueIds);
    } else {
      setDisplayData([]);
    }
  }, [data, uniqueIdField]);

  // Pagination handlers
  const handlePageInputChange = useCallback((event) => {
    const value = event.target.value;
    setPageInput(value);
  }, []);

  const handlePageInputBlur = useCallback(() => {
    let value = parseInt(pageInput, 10);
    if (isNaN(value) || value < 1) {
      value = 1;
    } else if (value > totalPages) {
      value = totalPages;
    }
    setPageInput(value);
    if (value !== pageNumber && onPageChange) {
      onPageChange(value);
    }
  }, [pageInput, totalPages, pageNumber, onPageChange]);

  const handlePageInputKeyPress = useCallback((event) => {
    if (event.key === 'Enter') {
      handlePageInputBlur();
    }
  }, [handlePageInputBlur]);

  const goToPage = useCallback((page) => {
    if (onPageChange && page >= 1 && page <= totalPages && page !== pageNumber) {
      onPageChange(page);
    }
  }, [onPageChange, totalPages, pageNumber]);

  // Calculate left position for each sticky column
  const getStickyPosition = (colIndex) => {
    if (colIndex === 0) return 0;
    return columns[0].width;
  };

  // Modified requestSort function to handle three states
  const requestSort = (key) => {
    if (key === 'sr_no') return;
    
    let direction = 'ascending';
    
    if (sortConfig.key === key) {
      if (sortConfig.direction === 'ascending') {
        direction = 'descending';
      } else if (sortConfig.direction === 'descending') {
        direction = null;
      }
    }
    
    setSortConfig({ key: direction === null ? null : key, direction });
  };

  // Function to convert date format for sorting
  const reverseDateFormat = (dateString) => {
    if (!dateString) return "";
    if (dateString.includes("T")) {
      return dateString;
    }
    if (dateString.includes("-")) {
      const parts = dateString.split("-");
      if (parts.length === 3) {
        if (parseInt(parts[0]) <= 31) {
          return `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
      }
    }
    return dateString;
  };

  // Apply sorting to the data
  const sortedData = useMemo(() => {
    if (!sortConfig.key || sortConfig.direction === null) return displayData;
    
    return [...displayData].sort((a, b) => {
      const column = columns.find(col => col.key === sortConfig.key);
      const type = column?.type || 'string';
      
      if (sortConfig.key === 'sr_no') return 0;
      
      let valueA = a[sortConfig.key];
      let valueB = b[sortConfig.key];
      
      if (type === 'number') {
        valueA = extractNumericValue(valueA);
        valueB = extractNumericValue(valueB);
      } else if (type === 'date') {
        valueA = new Date(reverseDateFormat(valueA || '')).getTime() || 0;
        valueB = new Date(reverseDateFormat(valueB || '')).getTime() || 0;
      }
      
      if (valueA === null || valueA === undefined) return sortConfig.direction === 'ascending' ? -1 : 1;
      if (valueB === null || valueB === undefined) return sortConfig.direction === 'ascending' ? 1 : -1;
      
      if (valueA < valueB) {
        return sortConfig.direction === 'ascending' ? -1 : 1;
      }
      if (valueA > valueB) {
        return sortConfig.direction === 'ascending' ? 1 : -1;
      }
      return 0;
    });
  }, [displayData, sortConfig, columns, extractNumericValue]);

  if (!displayData || displayData.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm w-full overflow-hidden">
        <div className="p-8 text-center text-gray-500">
          <div className="text-gray-400 mb-2">📋</div>
          <div className="font-medium">No data found</div>
          <div className="text-sm mt-1">{emptyMessage}</div>
        </div>
      </div>
    );
  }

  // Calculate total table width
  const totalTableWidth = columns.reduce((sum, col) => sum + col.width, 0);

  return (
    <div className="bg-white rounded-xl shadow-sm w-full overflow-hidden">
      {/* Custom thin scrollbar styles */}
      <style jsx>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(156, 163, 175, 0.4) rgba(156, 163, 175, 0.1);
        }
        
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(156, 163, 175, 0.1);
          border-radius: 3px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(156, 163, 175, 0.4);
          border-radius: 3px;
        }
        
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(156, 163, 175, 0.6);
        }
        
        .custom-scrollbar::-webkit-scrollbar-corner {
          background: rgba(156, 163, 175, 0.1);
        }
      `}</style>

      {/* Table container with thin scrollbar */}
      <div 
        className="w-full overflow-auto custom-scrollbar"
        style={{ 
          maxHeight: '60vh',
          WebkitOverflowScrolling: 'touch'
        }}
      >
        <div style={{ minWidth: `${totalTableWidth}px` }}>
          <table className="w-full border-collapse" style={{ tableLayout: 'fixed', width: `${totalTableWidth}px` }}>
            <colgroup>
              {columns.map((column) => (
                <col key={`col-${column.key}`} style={{ width: `${column.width}px` }} />
              ))}
            </colgroup>
            <thead className="bg-white/90 backdrop-blur-sm sticky top-0 z-10 border-b border-amber-100">
              <tr>
                {columns.map((column, colIndex) => {
                  const isSticky = !isMobile && column.sticky;
                  const leftPosition = isSticky ? `${getStickyPosition(colIndex)}px` : 'auto';
                  
                  return (
                    <th
                      key={column.key}
                      className={`px-6 py-3 text-left text-xs font-semibold text-amber-900 whitespace-nowrap ${
                        isSticky ? 'sticky z-20 bg-white/90 backdrop-blur-sm' : ''
                      } ${column.key !== 'sr_no' ? 'cursor-pointer' : 'cursor-default'}`}
                      style={{
                        left: leftPosition,
                        width: `${column.width}px`,
                        boxShadow: isSticky && colIndex === 1 ? '4px 0 5px -2px rgba(0,0,0,0.1)' : 'none'
                      }}
                      onClick={() => column.key !== 'sr_no' ? requestSort(column.key) : null}
                    >
                      <div className="flex items-center group">
                        <span className="mr-2">{column.label}</span>
                        {column.key !== 'sr_no' && (
                          <span className="flex-shrink-0 opacity-50 group-hover:opacity-100">
                            {sortConfig.key === column.key && sortConfig.direction ? (
                              sortConfig.direction === 'ascending' ? '▲' : '▼'
                            ) : (
                              '↕'
                            )}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sortedData.map((item, index) => {
                const isMatch = searchTerm && itemMatchesSearch(item);

                return (
                  <motion.tr
                    key={`row-${item._uniqueId || index}-${Math.random().toString(36).substr(2, 9)}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`hover:bg-amber-50/50 cursor-pointer ${
                      isMatch ? "bg-amber-100" : ""
                    }`}
                    onClick={() => onRowClick && onRowClick(item)}
                  >
                    {columns.map((column, colIndex) => {
                      const isSticky = !isMobile && column.sticky;
                      const leftPosition = isSticky ? `${getStickyPosition(colIndex)}px` : 'auto';
                      const bgColor = isMatch ? 'rgb(254 243 199)' : 'white';
                      
                      let cellContent;
                      
                      if (column.key === 'sr_no') {
                        const serialNumber = ((pageNumber - 1) * pageSize) + index + 1;
                        cellContent = serialNumber;
                      } else if (renderCustomCell && column.key !== 'sr_no') {
                        const customContent = renderCustomCell(item, column, index, extractNumericValue);
                        if (customContent !== null && customContent !== undefined) {
                          cellContent = customContent;
                        }
                      }
                      
                      if (cellContent === undefined) {
                        if (column.key === 'created_at' && item.created_at) {
                          cellContent = new Date(item.created_at).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          });
                        } else if (column.key === 'available_weight') {
                          const totalWeight = extractNumericValue(item.total_weight);
                          const usedWeight = extractNumericValue(item.used_weight);
                          const availableWeight = (totalWeight - usedWeight).toFixed(3);
                          cellContent = `${availableWeight} kg`;
                        } else if (column.key === 'available_quantity') {
                          const totalQuantity = parseFloat(item.total_quantity || 0);
                          const usedQuantity = parseFloat(item.used_quantity || 0);
                          const availableQuantity = totalQuantity - usedQuantity;
                          cellContent = availableQuantity;
                        } else {
                          cellContent = item[column.key] !== undefined && item[column.key] !== null
                            ? item[column.key].toString()
                            : '-';
                        }
                      }

                      return (
                        <td
                          key={column.key}
                          className={`px-6 py-4 text-xs ${
                            isMatch ? "text-amber-900 font-medium" : "text-gray-700"
                          } ${isSticky ? 'sticky' : ''} whitespace-nowrap overflow-hidden text-ellipsis`}
                          style={{
                            left: leftPosition,
                            width: `${column.width}px`,
                            background: isSticky ? bgColor : 'transparent',
                            boxShadow: isSticky && colIndex === 1 ? '4px 0 5px -2px rgba(0,0,0,0.1)' : 'none'
                          }}
                        >
                          {cellContent}
                        </td>
                      );
                    })}
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Table footer with pagination */}
      {onPageChange && totalPages > 0 && (
<div className="px-4 py-3 bg-white/90 backdrop-blur-sm border-t border-amber-100">
  <div className="flex flex-col sm:flex-row justify-end items-center gap-4">
    {/* Row count and search info */}
    {/* <div className="flex flex-col sm:flex-row items-center gap-2 text-xs text-gray-600">
    <span>
  Showing {totalCount.toLocaleString()} items
</span>
{searchTerm && (
  <span className="text-amber-600 bg-amber-50 px-2 py-1 rounded">
    Search: "{searchTerm}"
  </span>
)}


    </div> */}

    {/* Simple Pagination controls */}
    {totalPages > 1 && (
      <div className="flex items-center gap-3">
        {/* Previous page */}
        <button
          onClick={() => goToPage(pageNumber - 1)}
          disabled={pageNumber === 1}
          className="px-3 py-1 text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded disabled:text-gray-400 disabled:hover:bg-transparent transition-colors"
        >
          ← Previous
        </button>

        {/* Current page info */}
        <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded text-xs font-medium">
          {pageNumber} / {totalPages}
        </span>

        {/* Next page */}
        <button
          onClick={() => goToPage(pageNumber + 1)}
          disabled={pageNumber === totalPages}
          className="px-3 py-1 text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded disabled:text-gray-400 disabled:hover:bg-transparent transition-colors"
        >
          Next →
        </button>
      </div>
    )}
  </div>
</div>

      )}
    </div>
  );
};


