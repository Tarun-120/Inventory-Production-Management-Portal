

"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import SequenceManageModal from "../Sequence-Manage/SequenceManageModal";
import { DataTable } from "../common/Datatable";

const SequenceTable = ({ data, pageNumber = 1, pageSize = 10, onPageChange, onItemClick }) => {
  const router = useRouter();
  const [selectedItem, setSelectedItem] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSequence, setSelectedSequence] = useState(null);

  // Prepare data for the table
  const tableData = data?.results || [];
  const totalPages = data?.total_pages || 1;
  const totalCount = data?.total_count || 0;
  const currentPage = data?.current_page || pageNumber;

  // Define columns for the table
  const columns = [
    { key: "sr_no", label: "SR.NO", type: "number", width: 80, sticky: true },
    { key: "sequence_name", label: "SEQUENCE NAME", type: "string", width: 250, sticky: true },
    { key: "sequence_description", label: "DESCRIPTION", type: "string", width: 300 },
    { key: "no_of_steps", label: "STEP NO.", type: "number", width: 120 },
    { key: "product", label: "PRODUCT", type: "string", width: 200 },
    { key: "actions", label: "ACTIONS", type: "actions", width: 120 },
  ];

  // Handle item click
  const handleItemClick = (item) => {
    setSelectedItem(item);
    if (onItemClick) {
      onItemClick(item);
    }
  };

  // Handle manage button click - open modal
  const handleManageClick = (e, item) => {
    e.stopPropagation();
    setSelectedSequence(item);
    setIsModalOpen(true);
  };

  // Handler for edit action in modal
  const handleEditSequence = (sequence) => {
    router.push(`/inventories/sequences/edit/${sequence.sequence_id}`);
  };

  // Handler for add step action in modal
  const handleAddStep = (sequence) => {
    // Logic to add a step
    console.log("Adding step to sequence:", sequence);
  };

  // Custom cell renderer
  const renderCustomCell = (item, column, index) => {
    if (column.key === 'actions') {
      return (
        <div className="flex space-x-2">
          <button
            onClick={(e) => handleManageClick(e, item)}
            disabled={!item.is_editable}
            className={`${
              item.is_editable
                ? "bg-orange-500 hover:bg-orange-600"
                : "bg-gray-400 cursor-not-allowed"
            } w-full sm:w-auto text-white px-2 py-1 rounded-md
              transition-all duration-300 transform ${
                item.is_editable ? "hover:scale-105 active:scale-95" : ""
              } shadow-md hover:shadow-lg text-xs font-medium
              flex items-center justify-center gap-2`}
          >
            Manage
          </button>
        </div>
      );
    }
    return null;
  };

  return (
    <>
      <DataTable
        columns={columns}
        data={tableData}
        onRowClick={handleItemClick}
        renderCustomCell={renderCustomCell}
        emptyMessage="No sequences found"
        pageNumber={pageNumber}
        pageSize={pageSize}
        totalPages={totalPages}
        totalCount={totalCount}
        onPageChange={onPageChange}
        uniqueIdField="sequence_id"
      />

      {/* Sequence Manage Modal */}
      <SequenceManageModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        sequence={selectedSequence}
        onEdit={handleEditSequence}
        onAdd={handleAddStep}
      />
    </>
  );
};

export default SequenceTable;
