

'use client';

import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchBar } from '@/components/inventories/SearchBar';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { getData } from '@/api/API';
import DashboardLayout from '@/components/Layout/DashboardLayout';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import RawMaterialInventoryTable from '@/components/inventories/RawMaterialInventoryTable';

export default function RawMaterialInventoriesPage() {
  const router = useRouter();
  const [searchText, setSearchText] = useState('');
  const [inventoryData, setInventoryData] = useState({ 
    data: [], 
    totalPages: 1, 
    currentPage: 1,
    totalCount: 0
  });
  const [pageNumber, setPageNumber] = useState(1);
  const [error, setError] = useState(null);
  const [searchActive, setSearchActive] = useState(false);

  // Fetch raw material inventories
  const fetchRawMaterialInventories = async () => {
    const queryString = searchText
      ? `/inventory/search/raw_materials/?page=${pageNumber}&q=${encodeURIComponent(searchText)}`
      : `/inventory/search/raw_materials/?page=${pageNumber}`;

    try {
      const response = await getData(queryString);
      
      // Add serial number to each item
      if (response && response.data && response.data.results) {
        response.data.results = response.data.results.map((item, index) => ({
          ...item,
          sr_no: (pageNumber - 1) * 10 + index + 1 // Calculate serial number
        }));
      }
      
      return response;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // React Query for data fetching
  const { data: queryData, isLoading, refetch } = useQuery({
    queryKey: ['raw-material-inventories', pageNumber, searchText],
    queryFn: fetchRawMaterialInventories,
    select: (response) => ({
      inventoryData: response.data.results.map((item) => ({
        ...item,
        sr_no: item.sr_no || 0
      })),
      totalPages: response.data.total_pages,
      currentPage: response.data.current_page,
      totalCount: response.data.count || 0
    }),
    enabled: true,
    onError: (error) => {
      console.error('Fetch Raw Material Inventories Error:', error);
      setError(error.message);
    }
  });

  // Update inventory data when query data changes
  useEffect(() => {
    if (queryData) {
      setInventoryData({
        data: queryData.inventoryData,
        totalPages: queryData.totalPages,
        currentPage: queryData.currentPage,
        totalCount: queryData.totalCount
      });
    }
  }, [queryData]);

  // Search handling
  const handleSearch = (searchResults) => {
    if (searchResults && searchResults.length > 0) {
      const firstResult = searchResults[0];
      if (firstResult.searchTerm) {
        setSearchText(firstResult.searchTerm || '');
      }
    }
    setSearchActive(true);

    // Add serial numbers to search results
    const dataWithSerialNumbers = searchResults.map((item, index) => ({
      ...item,
      sr_no: index + 1 // Simple serial numbering for search results
    }));

    setInventoryData({
      data: dataWithSerialNumbers,
      totalPages: 1,
      currentPage: 1,
      totalCount: dataWithSerialNumbers.length
    });
  };

  // Clear search handling
  const handleClearSearch = () => {
    setSearchActive(false);
    setSearchText('');
    setPageNumber(1);
    refetch();
  };

  // Item click handler
  const handleItemClick = (item) => {
    handleClearSearch();
    localStorage.setItem('lastClickedItemId', item.id);
  };

  // Page change handler for table pagination
  const handlePageChange = (newPage) => {
    setPageNumber(newPage);
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col h-full text-sm bg-gradient-to-br from-amber-50 to-orange-100">
        {/* Compact Header - matching inventory page */}
        <div className="bg-white/90 backdrop-blur-sm border-b border-amber-100 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-amber-800">
                  Raw Material Inventories
                </h1>
                <p className="text-sm text-amber-600 mt-1">
                  {inventoryData?.totalCount ? (
                    <>Manage {inventoryData.totalCount.toLocaleString()} raw material items</>
                  ) : (
                    'View and manage raw material inventory items'
                  )}
                </p>
              </div>
              
              <button
                onClick={() => router.push('/add-stock?type=raw-material')}
                className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600 text-white px-3 py-2 rounded-md
                  transition-all duration-300 transform hover:scale-105 active:scale-95
                  shadow-md hover:shadow-lg text-xs md:text-sm font-medium
                  flex items-center justify-center gap-2"
              >
                <span className="hidden sm:inline">Add New</span> Raw Material
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <main className="space-y-4">
              {/* Search Bar */}
              <div className="w-full sm:w-[50%] md:w-[35%] lg:w-[25%] rounded-lg">
                <SearchBar
                  onSearch={handleSearch}
                  onClear={handleClearSearch}
                  className="w-full"
                />
              </div>

              {/* Table Container */}
              <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                {isLoading && !searchActive && (
                  <div className="flex justify-center items-center min-h-[300px]">
                    <LoadingSpinner size="sm"/>
                  </div>
                )}

                {error && (
                  <div className="flex justify-center items-center min-h-[300px]">
                    <ErrorMessage message={error} />
                  </div>
                )}

                {!isLoading && !error && (
                  <RawMaterialInventoryTable
                    data={inventoryData.data}
                    pageNumber={searchActive ? 1 : pageNumber}
                    onItemClick={handleItemClick}
                    pageSize={10}
                    totalPages={searchActive ? 1 : inventoryData.totalPages}
                    totalCount={inventoryData.totalCount || 0}
                    onPageChange={searchActive ? null : handlePageChange}
                    isLoading={isLoading}
                  />
                )}
              </div>
            </main>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
