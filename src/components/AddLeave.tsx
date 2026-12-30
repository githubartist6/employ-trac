import React from "react";
import { View, TouchableOpacity, Modal } from "react-native";
import { X } from "lucide-react-native";
import NewLeaveApplication from "./NewLeaveApplication";

interface AddLeaveProps {
  visible: boolean;
  onClose: () => void;
  employeeId?: string | null;
}

const AddLeave: React.FC<AddLeaveProps> = ({
  visible,
  onClose,
  employeeId,
}) => {
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black bg-opacity-50 justify-end">
        <View className="bg-white rounded-t-3xl p-6 max-h-[90%]">
          <View className="flex-row justify-between items-center mb-6">
            <TouchableOpacity
              onPress={onClose}
              className="rounded-full p-2 bg-gray-100"
            >
              <X size={20} color="#666" />
            </TouchableOpacity>
          </View>

          <NewLeaveApplication
            employeeId={employeeId}
            onSuccess={onClose}
          />
        </View>
      </View>
    </Modal>
  );
};

export default AddLeave;