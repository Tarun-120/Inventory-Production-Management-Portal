

'use client';
import { useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import PurchaseOrderTable from '../../components/Purchase-Order/po-table';
import { getData } from '@/api/API';
import DashboardLayout from '@/components/Layout/DashboardLayout';
import { Loading } from '@/components/PO-Approval/loading';
import EditPurchaseOrderPopup from '../../components/Purchase-Order/edit-podetails';
import SearchBar from '../../components/Purchase-Order/searchbar';

export default function PurchaseOrderPage() {
  const [pageNumber, setPageNumber] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const queryClient = useQueryClient();

  // Debounced search handler
  const handleSearch = useCallback((searchTerm) => {
    setIsSearching(true);
    setSearchText(searchTerm);
    setPageNumber(1);
    setTimeout(() => setIsSearching(false), 300);
  }, []);

  // Fetch purchase orders
  const { 
    data, 
    isLoading, 
    isError, 
    error, 
    isFetching,
    refetch 
  } = useQuery({
    queryKey: ['purchaseOrders', pageNumber, searchText],
    queryFn: async () => {
      const response = await getData(
        `/purchase-order-app/fetch-all-purchase-orders/?page=${pageNumber}&search=${encodeURIComponent(searchText)}`
      );
      return response;
    },
    select: (response) => ({
      totalPages: response?.total_pages || 1,
      currentPage: response?.current_page || 1,
      totalCount: response?.total_count || 0,
      data: (response?.data || []).map((obj, index) => ({
        ...obj,
        s_no: (pageNumber - 1) * 30 + index + 1,
      })),
    }),
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000,
    retry: 2,
    refetchOnWindowFocus: false,
  });

  // Page change handler
  const handlePageChange = useCallback((newPage) => {
    setPageNumber(newPage);
  }, []);

  // Modal handlers
  const handleEdit = useCallback((order) => {
    setSelectedOrder(order);
    setIsEditModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsEditModalOpen(false);
    setSelectedOrder(null);
  }, []);

  const handleUpdate = useCallback((updatedOrder) => {
    queryClient.invalidateQueries(['purchaseOrders']);
    setIsEditModalOpen(false);
    setSelectedOrder(null);
  }, [queryClient]);

  const handleRowClick = useCallback((order) => {
    handleEdit(order);
  }, [handleEdit]);

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  // Error state
  if (isError) {
    return (
      <DashboardLayout>
        <div className="flex flex-col h-screen">
          <header className="bg-white/80 backdrop-blur-sm border-b border-red-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
              <h1 className="text-xl sm:text-2xl font-bold text-red-800">Purchase Order Management</h1>
              <p className="text-sm text-red-600 mt-1">Error loading purchase orders</p>
            </div>
          </header>
          
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center p-8 bg-white rounded-xl shadow-sm max-w-md">
              <div className="text-red-500 text-4xl mb-4">⚠️</div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to Load Data</h3>
              <p className="text-gray-600 mb-4">
                {error?.message || 'An error occurred while fetching purchase orders'}
              </p>
              <button
                onClick={handleRefresh}
                className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col h-full bg-gradient-to-br from-amber-50 to-orange-100">
        {/* Compact Header */}
        <header className="bg-white/90 backdrop-blur-sm border-b border-amber-100 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-amber-800">
                  Purchase Order Management
                </h1>
                <p className="text-sm text-amber-600 mt-1">
                  {data?.totalCount ? (
                    <>Manage {data.totalCount.toLocaleString()} purchase orders</>
                  ) : (
                    'Search and manage purchase orders'
                  )}
                </p>
              </div>
              
              {/* <div className="flex items-center gap-2">
                <button
                  onClick={handleRefresh}
                  disabled={isFetching}
                  className="px-3 py-2 text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition-colors disabled:opacity-50"
                  title="Refresh data"
                >
                  <span className={`text-lg ${isFetching ? 'animate-spin' : ''}`}>🔄</span>
                </button>
              </div> */}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 h-full">
            {isLoading ? (
              <div className="flex justify-center items-center h-full">
                <div className="text-center">
                  <Loading />
                  <p className="text-amber-600 mt-4">Loading purchase orders...</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col h-full gap-3">
                {/* Compact Search Bar */}
                <div className="flex-shrink-0">
              <div className="w-full sm:w-[50%] md:w-[35%] lg:w-[25%] rounded-lg">
                    <SearchBar 
                      onSearch={handleSearch}
                      placeholder="Search by PO number, purchaser, supplier..."
                      isLoading={isSearching || isFetching}
                    />
                  </div>
                </div>

                {/* Table Container - Now includes pagination */}
                <div className="flex-1 overflow-hidden">
                  <PurchaseOrderTable
                    data={data?.data || []}
                    onRowClick={handleRowClick}
                    searchTerm={searchText}
                    pageNumber={pageNumber}
                    pageSize={30}
                    totalPages={data?.totalPages || 1}
                    totalCount={data?.totalCount || 0}
                    onPageChange={handlePageChange}
                    isLoading={isFetching}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && selectedOrder && (
        <EditPurchaseOrderPopup
          order={selectedOrder}
          onClose={handleCloseModal}
          onUpdate={handleUpdate}
        />
      )}
    </DashboardLayout>
  );
}

