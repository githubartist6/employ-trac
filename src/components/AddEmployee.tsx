
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import { X } from "lucide-react-native";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { jwtDecode } from "jwt-decode";

interface AddEmployeeProps {
  visible: boolean;
  onClose: () => void;
  onAddEmployee: (employee: {
    id?: string;
    name: string;
    position: string;
    department: string;
    email: string;
    phone: string;
    address: string;
    password?: string;
    role?: string;
    company?: string;
    dateOfJoining?: string;
    createdBy?: string;
  }) => void;
  departments: string[];
  companies?: string[];
  roles?: string[];
}

const AddEmployee: React.FC<AddEmployeeProps> = ({
  visible,
  onClose,
  onAddEmployee,
  departments,
  companies = ["default"],
  roles = ["employee", "manager", "admin"],
}) => {
  const [newEmployee, setNewEmployee] = useState({
    name: "",
    email: "",
    password: "",
    role: "employee",
    company: companies[0] || "default",
    phone: "",
    position: "",
    department: "",
    address: "",
    dateOfJoining: "",
    createdBy: "",
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const getAdminId = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        if (token) {
          const decoded: any = jwtDecode(token);
          const id = decoded?.id || decoded?.sub || "";
          setNewEmployee((prev) => ({ ...prev, createdBy: id }));
        }
      } catch (error) {
        console.log("Error getting admin ID", error);
      }
    };
    if (visible) getAdminId();
  }, [visible]);

  const validate = () => {
    if (!newEmployee.name.trim()) return "Name is required";
    if (!newEmployee.email.trim()) return "Email is required";
    if (!newEmployee.password.trim()) return "Password is required";
    if (!newEmployee.position.trim()) return "Position is required";
    if (!newEmployee.department.trim()) return "Department is required";
    return null;
  };

  const handleAdd = async () => {
    const err = validate();
    if (err) {
      alert(err);
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("token");
      const config = {
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
      };

      const payload = { ...newEmployee };

      const response = await axios.post(
        "http://192.168.0.104:4000/employee",
        payload,
        config
      );

      const result = response.data;
      onAddEmployee(result.data || result);
      setNewEmployee({
        name: "",
        email: "",
        password: "",
        role: "employee",
        company: companies[0] || "default",
        phone: "",
        position: "",
        department: "",
        address: "",
        dateOfJoining: "",
        createdBy: "",
      });
      onClose();
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to add employee";
      alert(message);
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
              Add New Employee
            </Text>
            <TouchableOpacity
              onPress={onClose}
              className="rounded-full p-2 bg-gray-100"
            >
              <X size={20} color="#666" />
            </TouchableOpacity>
          </View>

          <ScrollView
            className="max-h-[500]"
            showsVerticalScrollIndicator={false}
          >
            <View className="mb-4">
              <Text className="text-gray-700 mb-2">Full Name</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3"
                placeholder="Enter employee name"
                value={newEmployee.name}
                onChangeText={(text) =>
                  setNewEmployee({ ...newEmployee, name: text })
                }
                autoCapitalize="words"
              />
            </View>

            <View className="mb-4">
              <Text className="text-gray-700 mb-2">Position</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3"
                placeholder="Enter position"
                value={newEmployee.position}
                onChangeText={(text) =>
                  setNewEmployee({ ...newEmployee, position: text })
                }
              />
            </View>

            <View className="mb-4">
              <Text className="text-gray-700 mb-2">Department</Text>
              <View className="flex-row flex-wrap gap-2">
                {departments
                  .filter((dept) => dept !== "All")
                  .map((dept) => (
                    <TouchableOpacity
                      key={dept}
                      className={`px-4 py-2 rounded-full ${
                        newEmployee.department === dept
                          ? "bg-blue-500"
                          : "bg-gray-200"
                      }`}
                      onPress={() =>
                        setNewEmployee({ ...newEmployee, department: dept })
                      }
                    >
                      <Text
                        className={`${
                          newEmployee.department === dept
                            ? "text-white"
                            : "text-gray-700"
                        }`}
                      >
                        {dept}
                      </Text>
                    </TouchableOpacity>
                  ))}
              </View>
            </View>

            <View className="mb-4">
              <Text className="text-gray-700 mb-2">Role</Text>
              <View className="flex-row flex-wrap gap-2">
                {roles.map((r) => (
                  <TouchableOpacity
                    key={r}
                    className={`px-4 py-2 rounded-full ${
                      newEmployee.role === r ? "bg-blue-500" : "bg-gray-200"
                    }`}
                    onPress={() => setNewEmployee({ ...newEmployee, role: r })}
                  >
                    <Text
                      className={`${
                        newEmployee.role === r ? "text-white" : "text-gray-700"
                      }`}
                    >
                      {r}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="mb-4">
              <Text className="text-gray-700 mb-2">Company</Text>
              <View className="flex-row flex-wrap gap-2">
                {companies.map((c) => (
                  <TouchableOpacity
                    key={c}
                    className={`px-4 py-2 rounded-full ${
                      newEmployee.company === c ? "bg-blue-500" : "bg-gray-200"
                    }`}
                    onPress={() =>
                      setNewEmployee({ ...newEmployee, company: c })
                    }
                  >
                    <Text
                      className={`${
                        newEmployee.company === c
                          ? "text-white"
                          : "text-gray-700"
                      }`}
                    >
                      {c}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="mb-4">
              <Text className="text-gray-700 mb-2">Email</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3"
                placeholder="Enter email address"
                keyboardType="email-address"
                value={newEmployee.email}
                onChangeText={(text) =>
                  setNewEmployee({ ...newEmployee, email: text })
                }
                autoCapitalize="none"
              />
            </View>

            <View className="mb-4">
              <Text className="text-gray-700 mb-2">Phone</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3"
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                value={newEmployee.phone}
                onChangeText={(text) =>
                  setNewEmployee({ ...newEmployee, phone: text })
                }
              />
            </View>

            <View className="mb-4">
              <Text className="text-gray-700 mb-2">Address</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3"
                placeholder="Enter address"
                value={newEmployee.address}
                onChangeText={(text) =>
                  setNewEmployee({ ...newEmployee, address: text })
                }
              />
            </View>

            <View className="mb-4">
              <Text className="text-gray-700 mb-2">Date of Joining</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3"
                placeholder="YYYY-MM-DD"
                value={newEmployee.dateOfJoining}
                onChangeText={(text) =>
                  setNewEmployee({ ...newEmployee, dateOfJoining: text })
                }
              />
            </View>

            <View className="mb-6">
              <Text className="text-gray-700 mb-2">Password</Text>
              <TextInput
                className="bg-gray-100 rounded-lg px-4 py-3"
                placeholder="Enter password"
                secureTextEntry
                value={newEmployee.password}
                onChangeText={(text) =>
                  setNewEmployee({ ...newEmployee, password: text })
                }
                autoCapitalize="none"
              />
            </View>
          </ScrollView>

          <View className="flex-row gap-3 mt-4">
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
              className="flex-1 bg-blue-500 rounded-lg py-3 justify-center items-center"
              onPress={handleAdd}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text className="text-center text-white font-medium">
                  Add Employee
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default AddEmployee;
