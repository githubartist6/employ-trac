import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  Alert,
} from "react-native";
import { X } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface SetLeaveBalancesModalProps {
  visible: boolean;
  onClose: () => void;
  selectedEmployees: any[];
  onUpdateSuccess: () => void;
}

const SetLeaveBalancesModal: React.FC<SetLeaveBalancesModalProps> = ({
  visible,
  onClose,
  selectedEmployees,
  onUpdateSuccess,
}) => {
  const [leaveBalances, setLeaveBalances] = useState({
    totalCasualLeave: "",
    totalSickLeave: "",
    totalEarnedLeave: "",
  });
  const [loading, setLoading] = useState(false);

  const handleUpdate = async () => {
    if (
      !leaveBalances.totalCasualLeave ||
      !leaveBalances.totalSickLeave ||
      !leaveBalances.totalEarnedLeave
    ) {
      Alert.alert("Error", "Please fill in all leave balance fields");
      return;
    }

    const cl = parseInt(leaveBalances.totalCasualLeave);
    const sl = parseInt(leaveBalances.totalSickLeave);
    const el = parseInt(leaveBalances.totalEarnedLeave);

    if (cl < 0 || sl < 0 || el < 0) {
      Alert.alert("Error", "Leave balances cannot be negative");
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert(
          "Error",
          "No authentication token found. Please login again."
        );
        return;
      }

      const updatePromises = selectedEmployees.map(async (employee) => {
        const response = await fetch(
          `https://employ-trac.onrender.com/employee/${employee.id}`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              totalCasualLeave: cl,
              totalSickLeave: sl,
              totalEarnedLeave: el,
            }),
          }
        );

        if (!response.ok) {
          throw new Error(`Failed to update ${employee.name}`);
        }

        return response.json();
      });

      await Promise.all(updatePromises);

      Alert.alert(
        "Success",
        `Leave balances updated for ${selectedEmployees.length} employee(s)`
      );
      setLeaveBalances({
        totalCasualLeave: "",
        totalSickLeave: "",
        totalEarnedLeave: "",
      });
      onUpdateSuccess();
      onClose();
    } catch (error) {
      console.error("Error updating leave balances:", error);
      Alert.alert(
        "Error",
        (error as Error).message || "Failed to update leave balances"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black bg-opacity-50 justify-end">
        <View className="bg-white rounded-t-3xl p-6">
          <View className="flex-row justify-between items-center mb-6">
            <Text className="text-2xl font-bold text-gray-800">
              Set Leave Balances
            </Text>
            <TouchableOpacity
              onPress={onClose}
              className="rounded-full p-2 bg-gray-100"
            >
              <X size={20} color="#666" />
            </TouchableOpacity>
          </View>

          <Text className="text-gray-600 mb-4">
            Update leave balances for {selectedEmployees.length} selected
            employee(s)
          </Text>

          <View className="mb-4">
            <Text className="text-gray-700 mb-2">Casual Leave (CL)</Text>
            <TextInput
              className="bg-gray-100 rounded-lg px-4 py-3"
              placeholder="Enter CL balance"
              keyboardType="numeric"
              value={leaveBalances.totalCasualLeave}
              onChangeText={(text) =>
                setLeaveBalances({ ...leaveBalances, totalCasualLeave: text })
              }
            />
          </View>

          <View className="mb-4">
            <Text className="text-gray-700 mb-2">Sick Leave (SL)</Text>
            <TextInput
              className="bg-gray-100 rounded-lg px-4 py-3"
              placeholder="Enter SL balance"
              keyboardType="numeric"
              value={leaveBalances.totalSickLeave}
              onChangeText={(text) =>
                setLeaveBalances({ ...leaveBalances, totalSickLeave: text })
              }
            />
          </View>

          <View className="mb-6">
            <Text className="text-gray-700 mb-2">Earned Leave (EL)</Text>
            <TextInput
              className="bg-gray-100 rounded-lg px-4 py-3"
              placeholder="Enter EL balance"
              keyboardType="numeric"
              value={leaveBalances.totalEarnedLeave}
              onChangeText={(text) =>
                setLeaveBalances({ ...leaveBalances, totalEarnedLeave: text })
              }
            />
          </View>

          <View className="flex-row gap-3">
            <TouchableOpacity
              className="flex-1 bg-gray-200 rounded-lg py-3"
              onPress={onClose}
              disabled={loading}
            >
              <Text className="text-center text-gray-700 font-medium">
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 bg-blue-500 rounded-lg py-3"
              onPress={handleUpdate}
              disabled={loading}
            >
              <Text className="text-center text-white font-medium">
                {loading ? "Updating..." : "Update Balances"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default SetLeaveBalancesModal;
