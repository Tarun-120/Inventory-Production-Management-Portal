
"use client";

import { motion } from "framer-motion";
import { useState, useEffect, useMemo, useCallback } from "react";

export default function PurchaseOrderTable({ 
  data = [], 
  onRowClick, 
  searchTerm = "", 
  pageNumber = 1, 
  pageSize = 10,
  totalPages = 1,
  totalCount = 0,
  onPageChange,
  isLoading = false
}) {
  const [displayData, setDisplayData] = useState([]);
  const [isMobile, setIsMobile] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });
  const [pageInput, setPageInput] = useState(pageNumber);

  const columns = [
    { key: "serial_no", label: "SR.NO", type: "number", width: 80, sticky: true },  
    { key: "po_no", label: "PO NUMBER", type: "string", width: 180, sticky: true },
    { key: "purchaser", label: "PURCHASER", type: "string", width: 200 },
    { key: "supplier", label: "SUPPLIER", type: "string", width: 200 },
    { key: "total_amount", label: "TOTAL AMOUNT", type: "number", width: 160 },
    { key: "status", label: "STATUS", type: "string", width: 140 },
    { key: "is_approved", label: "APPROVAL STATUS", type: "boolean", width: 180 },
    { key: "created_at", label: "CREATED AT", type: "date", width: 160 },
    { key: "portal_source", label: "PORTAL SOURCE", type: "string", width: 180 },
  ];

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

  // Process data with unique IDs and validation
  useEffect(() => {
    if (data && Array.isArray(data) && data.length > 0) {
      const dataWithUniqueIds = data.map((item, index) => ({
        ...item,
        _uniqueId: item.id || item.po_no || `po-${index}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
      }));
      setDisplayData(dataWithUniqueIds);
    } else {
      setDisplayData([]);
    }
  }, [data]);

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

  // Calculate sticky position for columns
  const getStickyPosition = (colIndex) => {
    if (colIndex === 0) return 0;
    return columns[0].width;
  };

  // Extract numeric value helper
  const extractNumericValue = (value) => {
    if (value === null || value === undefined) return 0;
    if (typeof value === 'number') return value;
    const strValue = value.toString().replace(/[₹,\s]/g, '');
    const matches = strValue.match(/[-+]?[0-9]*\.?[0-9]+/);
    return matches ? parseFloat(matches[0]) : 0;
  };

  // Handle sorting
  const requestSort = (key) => {
    if (key === 'serial_no') return;
    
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

  // Date format conversion for sorting
  const parseDateForSorting = (dateString) => {
    if (!dateString) return 0;
    
    if (dateString.includes("T")) {
      return new Date(dateString).getTime();
    }
    
    if (dateString.includes("-")) {
      const parts = dateString.split("-");
      if (parts.length === 3) {
        if (parseInt(parts[0]) <= 31 && parseInt(parts[1]) <= 12) {
          return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`).getTime();
        }
        return new Date(dateString).getTime();
      }
    }
    
    return new Date(dateString).getTime() || 0;
  };

  // Apply sorting
  const sortedData = useMemo(() => {
    if (!sortConfig.key || sortConfig.direction === null) return displayData;
    
    return [...displayData].sort((a, b) => {
      const column = columns.find(col => col.key === sortConfig.key);
      const type = column?.type || 'string';
      
      if (sortConfig.key === 'serial_no') return 0;
      
      let valueA = a[sortConfig.key];
      let valueB = b[sortConfig.key];
      
      if (valueA === null || valueA === undefined) valueA = '';
      if (valueB === null || valueB === undefined) valueB = '';
      
      if (type === 'number') {
        valueA = extractNumericValue(valueA);
        valueB = extractNumericValue(valueB);
      } else if (type === 'date') {
        valueA = parseDateForSorting(valueA);
        valueB = parseDateForSorting(valueB);
      } else if (type === 'boolean') {
        valueA = valueA ? 1 : 0;
        valueB = valueB ? 1 : 0;
      } else {
        valueA = valueA.toString().toLowerCase();
        valueB = valueB.toString().toLowerCase();
      }
      
      if (valueA < valueB) {
        return sortConfig.direction === 'ascending' ? -1 : 1;
      }
      if (valueA > valueB) {
        return sortConfig.direction === 'ascending' ? 1 : -1;
      }
      return 0;
    });
  }, [displayData, sortConfig, columns]);

  // Search functionality
  const itemMatchesSearch = (item) => {
    if (!searchTerm) return false;
    const searchLower = searchTerm.toLowerCase();
    return Object.entries(item).some(([key, value]) => {
      if (key.startsWith('_')) return false;
      if (value === null || value === undefined) return false;
      return value.toString().toLowerCase().includes(searchLower);
    });
  };

  // Render custom cell content
  const renderCellContent = (item, column, index) => {
    const value = item[column.key];
    
    if (column.key === 'serial_no') {
      const serialNumber = ((pageNumber - 1) * pageSize) + index + 1;
      return serialNumber;
    }
    
    if (column.key === 'is_approved') {
      return (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          item.is_approved 
            ? 'bg-green-100 text-green-800' 
            : 'bg-yellow-100 text-yellow-800'
        }`}>
          {item.is_approved ? "Approved" : "Pending"}
        </span>
      );
    }
    
    if (column.key === 'status') {
      const statusColors = {
        'completed': 'bg-green-100 text-green-800',
        'pending': 'bg-yellow-100 text-yellow-800',
        'cancelled': 'bg-red-100 text-red-800',
        'draft': 'bg-gray-100 text-gray-800'
      };
      
      const colorClass = statusColors[value?.toLowerCase()] || 'bg-gray-100 text-gray-800';
      
      return (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${colorClass}`}>
          {value || '-'}
        </span>
      );
    }
    
    if (column.key === 'created_at' && value) {
      try {
        const date = new Date(value);
        if (isNaN(date.getTime())) {
          return value;
        }
        return date.toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      } catch (error) {
        return value;
      }
    }
    
    if (column.key === 'total_amount' && value) {
      const numericValue = extractNumericValue(value);
      if (numericValue > 0) {
        return `₹${numericValue.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        })}`;
      }
    }
    
    return value !== undefined && value !== null && value !== ''
      ? value.toString()
      : '-';
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm w-full overflow-hidden">
        <div className="p-8 text-center text-gray-500">
          <div className="animate-pulse">Loading purchase orders...</div>
        </div>
      </div>
    );
  }

  // Empty state
  if (!displayData || displayData.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm w-full overflow-hidden">
        <div className="p-8 text-center text-gray-500">
          <div className="text-gray-400 mb-2">📋</div>
          <div className="font-medium">No purchase orders found</div>
          <div className="text-sm mt-1">
            {searchTerm ? 'Try adjusting your search criteria' : 'Purchase orders will appear here when available'}
          </div>
        </div>
      </div>
    );
  }

  // Calculate total table width
  const totalTableWidth = columns.reduce((sum, col) => sum + col.width, 0);

  return (
    <div className="bg-white rounded-xl shadow-sm w-full overflow-hidden">
      {/* Custom scrollbar styles - Light Grey */}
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

      {/* Table container with light grey thin scrollbar */}
      <div 
        className="w-full overflow-auto custom-scrollbar"
        style={{ 
          maxHeight: '60vh',
          WebkitOverflowScrolling: 'touch'
        }}
      >
        <div style={{ minWidth: `${totalTableWidth}px` }}>
          <table 
            className="w-full border-collapse"
            style={{ 
              tableLayout: 'fixed',
              width: `${totalTableWidth}px`
            }}
          >
            <colgroup>
              {columns.map((column) => (
                <col key={`col-${column.key}`} style={{ width: `${column.width}px` }} />
              ))}
            </colgroup>
            
            {/* Sticky Header with same background as page header */}
            <thead className="bg-white/90 backdrop-blur-sm sticky top-0 z-10 border-b border-amber-100">
              <tr>
                {columns.map((column, colIndex) => {
                  const isSticky = !isMobile && column.sticky;
                  const leftPosition = isSticky ? `${getStickyPosition(colIndex)}px` : 'auto';
                  const canSort = column.key !== 'serial_no';
                  
                  return (
                    <th
                      key={column.key}
                      className={`px-4 py-3 text-left text-xs font-semibold text-amber-900 ${
                        isSticky ? 'sticky z-20 bg-white/90 backdrop-blur-sm' : ''
                      } ${canSort ? 'cursor-pointer hover:bg-amber-50/50' : 'cursor-default'}`}
                      style={{
                        left: leftPosition,
                        width: `${column.width}px`,
                        boxShadow: isSticky && colIndex === 1 ? '4px 0 5px -2px rgba(0,0,0,0.1)' : 'none'
                      }}
                      onClick={() => canSort ? requestSort(column.key) : null}
                    >
                      <div className="flex items-center justify-between group">
                        <span className="break-words leading-tight">{column.label}</span>
                        {canSort && (
                          <span className="flex-shrink-0 ml-1 opacity-50 group-hover:opacity-100">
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
            
            {/* Body */}
            <tbody className="divide-y divide-gray-100">
              {sortedData.map((item, index) => {
                const isMatch = searchTerm && itemMatchesSearch(item);

                return (
                  <motion.tr
                    key={item._uniqueId}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.02, 0.5) }}
                    className={`hover:bg-amber-50/50 transition-colors duration-150 ${
                      onRowClick ? 'cursor-pointer' : ''
                    } ${isMatch ? "bg-amber-100" : ""}`}
                    onClick={() => onRowClick && onRowClick(item)}
                  >
                    {columns.map((column, colIndex) => {
                      const isSticky = !isMobile && column.sticky;
                      const leftPosition = isSticky ? `${getStickyPosition(colIndex)}px` : 'auto';
                      const bgColor = isMatch ? 'rgb(254 243 199)' : 'white';
                      
                      const cellContent = renderCellContent(item, column, index);

                      return (
                        <td
                          key={`${item._uniqueId}-${column.key}`}
                          className={`px-4 py-3 text-xs ${
                            isMatch ? "text-amber-900 font-medium" : "text-gray-700"
                          } ${isSticky ? 'sticky' : ''}`}
                          style={{
                            left: leftPosition,
                            width: `${column.width}px`,
                            background: isSticky ? bgColor : 'transparent',
                            boxShadow: isSticky && colIndex === 1 ? '4px 0 5px -2px rgba(0,0,0,0.1)' : 'none'
                          }}
                        >
                          <div 
                            className="break-words leading-relaxed overflow-hidden"
                            title={typeof cellContent === 'string' ? cellContent : ''}
                            style={{
                              maxHeight: '3rem',
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical'
                            }}
                          >
                            {cellContent}
                          </div>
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
      
      {/* Table footer with pagination and row count */}
      <div className="px-4 py-3 bg-white/90 backdrop-blur-sm border-t border-amber-100">
        <div className="flex flex-col sm:flex-row justify-end items-center gap-4">
          {/* Row count and search info */}
          {/* <div className="flex flex-col sm:flex-row items-center gap-2 text-xs text-gray-600">
            <span>
              Showing {displayData.length} of {totalCount.toLocaleString()} purchase orders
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
    </div>
  );
}

