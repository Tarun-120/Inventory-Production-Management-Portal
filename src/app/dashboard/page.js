'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '../../components/Layout/DashboardLayout';
import { useQuery } from '@tanstack/react-query';
import axiosInstance from '../lib/apiInstances/axios';
import { 
  ChartBarIcon, 
  RefreshIcon, 
  ExclamationCircleIcon,
  DocumentDownloadIcon,
  SearchIcon,
  ArrowSmDownIcon,
  ArrowSmUpIcon,
  ClockIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  CubeIcon,
  CollectionIcon,
  ViewGridIcon,
  DatabaseIcon,
  CheckCircleIcon,
  XCircleIcon,
  MenuIcon
} from '@heroicons/react/outline';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('raw_materials');
  const [activeOperation, setActiveOperation] = useState('check_in');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboardData'],
    queryFn: async () => {
      const response = await axiosInstance.get('/inventory/dashboard/');
      return response.data;
    }
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  // Helper function to safely access nested properties
  const getNestedValue = (obj, path) => {
    if (!path || !obj) return '';
    const properties = path.split('.');
    let value = obj;
    
    for (const prop of properties) {
      if (prop.includes('[')) {
        const arrayProp = prop.split('[')[0];
        const index = parseInt(prop.split('[')[1].split(']')[0]);
        
        if (!value[arrayProp] || !value[arrayProp][index]) return '';
        value = value[arrayProp][index];
      } else {
        if (value === null || value === undefined || !value.hasOwnProperty(prop)) {
          return '';
        }
        value = value[prop];
      }
    }
    
    return value;
  };

  // Format date string
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
     
    });
  };

  // Column configurations for different data types
  const columnConfigs = {
    raw_materials: {
      check_in: [
        { header: 'Date', accessor: 'history_date', formatter: formatDate, mobile: true },
        { header: 'Material', accessor: 'raw_material.name', mobile: true },
        { header: 'Quantity', accessor: 'quantity', mobile: true },
        { header: 'Weight', accessor: 'weight', mobile: false },
        { header: 'Process', accessor: 'process_step.name', mobile: false },
        { header: 'Scrap Qty', accessor: 'scrap.quantity', mobile: false },
        { header: 'Scrap Weight', accessor: 'scrap.weight', mobile: false },
        { header: 'Created by', accessor: 'done_by', mobile: true }
      ],
      check_out: [
        { header: 'Date', accessor: 'history_date', formatter: formatDate, mobile: true },
        { header: 'Material', accessor: 'raw_material.name', mobile: true },
        { header: 'Quantity', accessor: 'quantity', mobile: true },
        { header: 'Weight', accessor: 'weight', mobile: false },
        { header: 'Process', accessor: 'process_step.name', mobile: false },
        { header: 'Output', accessor: 'output_products[0].product_name', mobile: false },
        { header: 'Scrap Qty', accessor: 'output_products[0].scrap_quantity', mobile: false },
        { header: 'Scrap Weight', accessor: 'output_products[0].scrap_weight', mobile: false },
        { header: 'Created by', accessor: 'done_by', mobile: true }
      ]
    },
    products: {
      check_in: [
        { header: 'Date', accessor: 'history_date', formatter: formatDate, mobile: true },
        { header: 'Product', accessor: 'product.name', mobile: true },
        { header: 'Quantity', accessor: 'quantity', mobile: true },
        { header: 'Weight', accessor: 'weight', mobile: false },
        { header: 'Process', accessor: 'process_step.name', mobile: false },
        { header: 'Input', accessor: 'input_material.name', mobile: false },
        { header: 'Scrap Qty', accessor: 'scrap.quantity', mobile: false },
        { header: 'Scrap Weight', accessor: 'scrap.weight', mobile: false },
        { header: 'Created by', accessor: 'done_by', mobile: true }
      ],
      check_out: [
        { header: 'Date', accessor: 'history_date', formatter: formatDate, mobile: true },
        { header: 'Product', accessor: 'product.name', mobile: true },
        { header: 'Quantity', accessor: 'quantity', mobile: true },
        { header: 'Weight', accessor: 'weight', mobile: false },
        { header: 'Process', accessor: 'process_step.name', mobile: false },
        { header: 'Scrap Qty', accessor: 'scrap.quantity', mobile: false },
        { header: 'Scrap Weight', accessor: 'scrap.weight', mobile: false },
        { header: 'Created By', accessor: 'done_by', mobile: true }
      ]
    },
    coils: {
      check_in: [
        { header: 'Date', accessor: 'history_date', formatter: formatDate, mobile: true },
        { header: 'Coil', accessor: 'coil.name', mobile: true },
        { header: 'Quantity', accessor: 'quantity', mobile: true },
        { header: 'Weight', accessor: 'weight', mobile: false },
        { header: 'Thickness', accessor: 'coil.thickness', mobile: false },
        { header: 'Slit Size', accessor: 'coil.slit_size', mobile: false },
        { header: 'Created By', accessor: 'done_by', mobile: true }
      ],
      check_out: [
        { header: 'Date', accessor: 'history_date', formatter: formatDate, mobile: true },
        { header: 'Coil', accessor: 'coil.name', mobile: true },
        { header: 'Quantity', accessor: 'quantity', mobile: true },
        { header: 'Weight', accessor: 'weight', mobile: false },
        { header: 'Remarks', accessor: 'remarks', mobile: false },
        { header: 'Created By', accessor: 'done_by', mobile: true }
      ]
    }
  };

  // Filter data based on search term
  const filterData = (items, type, operation) => {
    if (!items || !searchTerm) return items;
    
    return items.filter(item => {
      const columns = columnConfigs[type][operation];
      return columns.some(column => {
        const value = getNestedValue(item, column.accessor);
        return value && value.toString().toLowerCase().includes(searchTerm.toLowerCase());
      });
    });
  };

  // Table loading skeleton
  const TableSkeleton = () => (
    <div className="animate-pulse space-y-3">
      <div className="h-10 bg-gradient-to-r from-slate-200 to-slate-300 rounded-lg"></div>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-12 bg-gradient-to-r from-slate-100 to-slate-200 rounded-lg"></div>
      ))}
    </div>
  );

  // Mobile Card View Component
  const MobileCardView = ({ items, type, operation }) => {
    const columns = columnConfigs[type][operation];
    const mobileColumns = columns.filter(col => col.mobile);
    
    return (
      <div className="space-y-4">
        {items.map((item, index) => (
          <div key={index} className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded">
                #{index + 1}
              </span>
              <span className="text-xs text-slate-400">
                {formatDate(getNestedValue(item, 'history_date'))}
              </span>
            </div>
            
            <div className="space-y-2">
              {mobileColumns.slice(1).map((column, colIndex) => {
                const value = getNestedValue(item, column.accessor);
                const displayValue = column.formatter ? column.formatter(value) : value;
                
                if (column.accessor.includes('scrap') && !value) {
                  return (
                    <div key={colIndex} className="flex justify-between items-center">
                      <span className="text-sm font-medium text-slate-600">{column.header}:</span>
                      <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded">N/A</span>
                    </div>
                  );
                }
                
                return (
                  <div key={colIndex} className="flex justify-between items-center">
                    <span className="text-sm font-medium text-slate-600">{column.header}:</span>
                    <span className="text-sm text-slate-800 font-medium">{displayValue || '-'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Render data table with mobile responsiveness
  const renderTable = (type, operation) => {
    if (isLoading) {
      return <TableSkeleton />;
    }

    if (!data || !data.data || !data.data[type] || !data.data[type][operation]) {
      return (
        <div className="text-center py-12 sm:py-16 bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl">
          <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 bg-gradient-to-br from-slate-400 to-slate-500 rounded-full flex items-center justify-center">
            <ExclamationCircleIcon className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-slate-800 mb-2">No Data Available</h3>
          <p className="text-sm sm:text-base text-slate-600 px-4">There is currently no data to display for this section.</p>
        </div>
      );
    }

    let items = data.data[type][operation];
    
    if (items.length === 0) {
      return (
        <div className="text-center py-12 sm:py-16 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl">
          <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
            <DatabaseIcon className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-slate-800 mb-2">No Records Found</h3>
          <p className="text-sm sm:text-base text-slate-600 px-4">No records were found for this section.</p>
        </div>
      );
    }

    items = filterData(items, type, operation);
    
    if (items.length === 0) {
      return (
        <div className="text-center py-12 sm:py-16 bg-gradient-to-br from-amber-50 to-orange-100 rounded-xl">
          <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center">
            <SearchIcon className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-slate-800 mb-2">No Matching Records</h3>
          <p className="text-sm sm:text-base text-slate-600 px-4">No records match your search criteria.</p>
        </div>
      );
    }

    const columns = columnConfigs[type][operation];

    return (
      <>
        {/* Desktop Table View */}
        <div className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-gradient-to-r from-slate-50 to-slate-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    S.No
                  </th>
                  {columns.map((column, index) => (
                    <th 
                      key={index}
                      className="px-6 py-4 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider"
                    >
                      {column.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100">
                {items.map((item, rowIndex) => (
                  <tr key={rowIndex} className="hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-600">
                      {rowIndex + 1}
                    </td>
                    {columns.map((column, colIndex) => {
                      const value = getNestedValue(item, column.accessor);
                                            const displayValue = column.formatter ? column.formatter(value) : value;
                      
                      if (column.accessor.includes('scrap') && !value) {
                        return (
                          <td key={colIndex} className="px-6 py-4 whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                              N/A
                            </span>
                          </td>
                        );
                      }
                      
                      return (
                        <td key={colIndex} className="px-6 py-4 whitespace-nowrap text-sm text-slate-800 font-medium">
                          {displayValue || '-'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Desktop Table Footer */}
          <div className="bg-gradient-to-r from-slate-50 to-slate-100 px-6 py-3 border-t border-slate-200">
            <div className="flex items-center justify-between text-sm text-slate-600">
              <div className="flex items-center space-x-2">
                <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                <span>Showing <span className="font-semibold text-slate-800">{items.length}</span> records</span>
              </div>
              {/* <div className="flex items-center space-x-2">
                <ClockIcon className="h-4 w-4 text-slate-400" />
                <span>Last updated: {new Date().toLocaleTimeString()}</span>
              </div> */}
            </div>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="lg:hidden">
          <MobileCardView items={items} type={type} operation={operation} />
          
          {/* Mobile Footer */}
          <div className="mt-4 bg-gradient-to-r from-slate-50 to-slate-100 px-4 py-3 rounded-lg border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0 text-sm text-slate-600">
              <div className="flex items-center space-x-2">
                <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
                <span>Showing <span className="font-semibold text-slate-800">{items.length}</span> records</span>
              </div>
              <div className="flex items-center space-x-2">
                <ClockIcon className="h-4 w-4 text-slate-400" />
                <span>Updated: {new Date().toLocaleTimeString()}</span>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  };

  // Loading state for the entire page
  if (isLoading && !data) {
    return (
      <DashboardLayout>
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
            <div className="animate-pulse space-y-4 sm:space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-slate-200">
                <div className="h-6 bg-gradient-to-r from-slate-200 to-slate-300 rounded w-1/2 sm:w-1/4 mb-4"></div>
                <div className="h-4 bg-gradient-to-r from-slate-100 to-slate-200 rounded w-3/4 sm:w-1/2"></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-slate-200">
                    <div className="h-4 bg-gradient-to-r from-slate-200 to-slate-300 rounded w-1/2 sm:w-1/3 mb-2"></div>
                    <div className="h-8 bg-gradient-to-r from-slate-100 to-slate-200 rounded w-2/3 sm:w-1/2"></div>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-slate-200">
                <TableSkeleton />
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <DashboardLayout>
        <div className="min-h-screen bg-gradient-to-br from-red-50 via-pink-50 to-rose-100 flex items-center justify-center p-4">
          <div className="max-w-md mx-auto text-center bg-white rounded-xl shadow-lg p-6 sm:p-8 border border-red-200">
            <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4 sm:mb-6 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center">
              <XCircleIcon className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-800 mb-4">Something went wrong</h2>
            <p className="text-sm sm:text-base text-slate-600 mb-6">We encountered an error while loading your dashboard data.</p>
            <button
              onClick={handleRefresh}
              className="inline-flex items-center px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-red-500 to-pink-600 text-white font-semibold rounded-lg hover:from-red-600 hover:to-pink-700 transition-all duration-200 shadow-md hover:shadow-lg text-sm sm:text-base"
            >
              <RefreshIcon className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              Try Again
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Tab configurations with colors
  const tabConfigs = [
    { 
      key: 'raw_materials', 
      label: 'Raw Materials', 
      shortLabel: 'Raw Materials',
      icon: CubeIcon,
      color: 'from-blue-500 to-cyan-600',
      bgColor: 'from-blue-50 to-cyan-100',
      textColor: 'text-blue-700'
    },
    { 
      key: 'products', 
      label: 'Products', 
      shortLabel: 'Products',
      icon: CollectionIcon,
      color: 'from-emerald-500 to-teal-600',
      bgColor: 'from-emerald-50 to-teal-100',
      textColor: 'text-emerald-700'
    },
    { 
      key: 'coils', 
      label: 'Coils', 
      shortLabel: 'Coils',
      icon: ViewGridIcon,
      color: 'from-purple-500 to-violet-600',
      bgColor: 'from-purple-50 to-violet-100',
      textColor: 'text-purple-700'
    }
  ];

  const activeTabConfig = tabConfigs.find(tab => tab.key === activeTab);

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
          {/* Header */}
          <div className="bg-white rounded-xl shadow-lg mb-4 sm:mb-6 border border-slate-200 overflow-hidden">
            <div className={`bg-gradient-to-r ${activeTabConfig.bgColor} px-4 sm:px-6 py-4 sm:py-6`}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
                <div className="flex items-center space-x-3 sm:space-x-4">
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br ${activeTabConfig.color} rounded-xl flex items-center justify-center shadow-md`}>
                    <activeTabConfig.icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Inventory Dashboard</h1>
                    <p className="text-sm sm:text-base text-slate-600 mt-1">Monitor and manage your inventory operations</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 sm:space-x-3">
                  <button
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                    className="inline-flex items-center px-3 sm:px-4 py-2 bg-white text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-all duration-200 shadow-md hover:shadow-lg border border-slate-200 text-sm"
                  >
                    <RefreshIcon className={`h-4 w-4 mr-1 sm:mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
                    <span className="sm:hidden">↻</span>
                  </button>
                  
                  {/* <button className="inline-flex items-center px-3 sm:px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-medium rounded-lg hover:from-indigo-600 hover:to-purple-700 transition-all duration-200 shadow-md hover:shadow-lg text-sm">
                    <DocumentDownloadIcon className="h-4 w-4 mr-1 sm:mr-2" />
                    <span className="hidden sm:inline">Export</span>
                    <span className="sm:hidden">↓</span>
                  </button> */}
                </div>
              </div>
            </div>
            
            {/* Search Bar */}
            {/* <div className="px-4 sm:px-6 py-4 bg-white">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <SearchIcon className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search records..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 sm:py-3 border border-slate-300 rounded-lg text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                />
              </div>
            </div> */}
          </div>

          {/* Tab Navigation */}
          <div className="bg-white rounded-xl shadow-lg mb-4 sm:mb-6 border border-slate-200 overflow-hidden">
            <div className="flex">
              {tabConfigs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                
                return (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex-1 flex flex-col sm:flex-row items-center justify-center px-3 sm:px-6 py-3 sm:py-4 font-semibold transition-all duration-300 relative text-sm sm:text-base ${
                      isActive
                        ? `bg-gradient-to-r ${tab.bgColor} ${tab.textColor}`
                        : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className={`h-4 w-4 sm:h-5 sm:w-5 mb-1 sm:mb-0 sm:mr-3 ${isActive ? tab.textColor : 'text-slate-500'}`} />
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    {isActive && (
                      <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${tab.color}`}></div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

                   {/* Statistics Cards */}
          {data && data.data && data.data[activeTab] && (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-6">
              <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 border border-slate-200 hover:shadow-lg transition-all duration-300">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center shadow-sm">
                      <TrendingUpIcon className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                    </div>
                  </div>
                  <div className="ml-2 sm:ml-3 min-w-0 flex-1">
                    <h3 className="text-xs font-medium text-slate-600 uppercase tracking-wide truncate">Check-In</h3>
                    <p className="text-lg sm:text-xl font-bold text-slate-800">
                      {data.data[activeTab].check_in?.length || 0}
                    </p>
                    <p className="text-xs text-emerald-600 font-medium">
                      ↗ Records
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 border border-slate-200 hover:shadow-lg transition-all duration-300">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-sm">
                      <TrendingDownIcon className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                    </div>
                  </div>
                  <div className="ml-2 sm:ml-3 min-w-0 flex-1">
                    <h3 className="text-xs font-medium text-slate-600 uppercase tracking-wide truncate">Check-Out</h3>
                    <p className="text-lg sm:text-xl font-bold text-slate-800">
                      {data.data[activeTab].check_out?.length || 0}
                    </p>
                    <p className="text-xs text-blue-600 font-medium">
                      ↘ Records
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Operation Tabs and Table */}
          <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
            <div className="border-b border-slate-200">
              <nav className="flex">
                <button
                  onClick={() => setActiveOperation('check_in')}
                  className={`flex-1 py-3 sm:py-4 px-4 sm:px-6 text-center font-semibold transition-all duration-200 text-sm sm:text-base ${
                    activeOperation === 'check_in'
                      ? 'bg-gradient-to-r from-emerald-50 to-teal-100 text-emerald-700 border-b-2 border-emerald-500'
                      : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-center justify-center">
                    <TrendingUpIcon className="h-4 w-4 sm:h-5 sm:w-5 mb-1 sm:mb-0 sm:mr-2" />
                    <span className="hidden sm:inline">Check-In History</span>
                    <span className="sm:hidden">Check-In</span>
                  </div>
                </button>
                <button
                  onClick={() => setActiveOperation('check_out')}
                  className={`flex-1 py-3 sm:py-4 px-4 sm:px-6 text-center font-semibold transition-all duration-200 text-sm sm:text-base ${
                    activeOperation === 'check_out'
                      ? 'bg-gradient-to-r from-blue-50 to-indigo-100 text-blue-700 border-b-2 border-blue-500'
                      : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-center justify-center">
                    <TrendingDownIcon className="h-4 w-4 sm:h-5 sm:w-5 mb-1 sm:mb-0 sm:mr-2" />
                    <span className="hidden sm:inline">Check-Out History</span>
                    <span className="sm:hidden">Check-Out</span>
                  </div>
                </button>
              </nav>
            </div>

            <div className="p-4 sm:p-6">
              {renderTable(activeTab, activeOperation)}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
