import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  FlatList,
} from "react-native";
import {
  Search,
  User,
  Mail,
  Calendar,
  Building,
  Plus,
  MoreVertical,
  CheckCircle,
} from "lucide-react-native";
import { useNavigation, NavigationProp } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AddEmployee from "../components/AddEmployee";

interface Employee {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  position?: string;
  department?: string;
  address?: string;
  dateOfJoining?: string;
  profilePicture?: string;
}

const EmployeeManagementScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<string[]>(["All"]);
  const [showAddModal, setShowAddModal] = useState(false);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setError("Authentication token not found. Please log in again.");
        return;
      }
      const res = await fetch(`https://employ-trac.onrender.com/employee`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = await res.json();
      if (body && body.success && body.data) {
        setEmployees(body.data);
        // Extract unique departments
        const uniqueDepartments = Array.from(
          new Set(
            body.data.map((emp: Employee) => emp.department).filter(Boolean)
          )
        ) as string[];
        setDepartments(["All", ...uniqueDepartments]);
      } else {
        setError("Failed to fetch employees");
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch employees");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const filteredEmployees = employees.filter((employee) => {
    const matchesSearch =
      employee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (employee.position &&
        employee.position.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (employee.department &&
        employee.department.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesDepartment =
      selectedDepartment === "All" ||
      employee.department === selectedDepartment;

    return matchesSearch && matchesDepartment;
  });

  const toggleEmployeeSelection = (id: string) => {
    if (selectedEmployees.includes(id)) {
      setSelectedEmployees(selectedEmployees.filter((empId) => empId !== id));
    } else {
      setSelectedEmployees([...selectedEmployees, id]);
    }

    setShowBulkActions(
      selectedEmployees.length > 0 || !selectedEmployees.includes(id)
    );
  };

  const selectAllEmployees = () => {
    if (selectedEmployees.length === filteredEmployees.length) {
      setSelectedEmployees([]);
      setShowBulkActions(false);
    } else {
      setSelectedEmployees(filteredEmployees.map((emp) => emp._id));
      setShowBulkActions(true);
    }
  };

  const clearSelection = () => {
    setSelectedEmployees([]);
    setShowBulkActions(false);
  };

  useEffect(() => {
    if (selectedEmployees.length === 0) {
      setShowBulkActions(false);
    }
  }, [selectedEmployees]);

  const handleAddEmployee = (newEmployee: any) => {
    setEmployees((prev) => [...prev, newEmployee]);
    // Update departments if new department is added
    if (
      newEmployee.department &&
      !departments.includes(newEmployee.department)
    ) {
      setDepartments((prev) => [...prev, newEmployee.department]);
    }
  };

  const renderEmployeeCard = ({ item }: { item: (typeof employees)[0] }) => (
    <View className="bg-white rounded-xl p-4 mb-3 shadow-sm border border-gray-100">
      <TouchableOpacity
        className="flex-row items-center"
        onPress={() =>
          navigation.navigate("EmployeeDetails", { employeeId: item._id })
        }
      >
        <TouchableOpacity
          className={`mr-3 ${
            selectedEmployees.includes(item._id)
              ? "bg-blue-500"
              : "border border-gray-300"
          } rounded-full w-6 h-6 items-center justify-center`}
          onPress={(e) => {
            e.stopPropagation();
            toggleEmployeeSelection(item._id);
          }}
        >
          {selectedEmployees.includes(item._id) && (
            <CheckCircle size={16} color="white" />
          )}
        </TouchableOpacity>

        <Image
          source={{
            uri: item?.profilePicture
              ? `https://employ-trac.onrender.com/${item.profilePicture}`
              : "https://via.placeholder.com/48",
          }}
          className="w-14 h-14 rounded-full mr-3"
        />

        <View className="flex-1">
          <View className="flex-row justify-between items-start">
            <View>
              <Text className="font-bold text-lg">{item.name}</Text>
              <Text className="text-gray-600">{item.position || "N/A"}</Text>
            </View>
            <TouchableOpacity onPress={(e) => e.stopPropagation()}>
              <MoreVertical size={20} color="#666" />
            </TouchableOpacity>
          </View>

          <View className="flex-row mt-2">
            <Building size={14} color="#666" className="mr-1" />
            <Text className="text-gray-500 text-sm">
              {item.department || "N/A"}
            </Text>
          </View>

          <View className="flex-row mt-1">
            <Mail size={14} color="#666" className="mr-1" />
            <Text className="text-gray-500 text-sm">{item.email}</Text>
          </View>

          {item.dateOfJoining && (
            <View className="flex-row mt-1">
              <Calendar size={14} color="#666" className="mr-1" />
              <Text className="text-gray-500 text-sm">
                {new Date(item.dateOfJoining).toLocaleDateString()}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );

  return (
    <View className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white pt-12 pb-4 px-4 shadow-sm">
        <View className="flex-row justify-between items-center mb-4 mt-2">
          <Text className="text-2xl font-bold">Employee Management</Text>
          <TouchableOpacity
            className="bg-blue-500 rounded-full p-2"
            onPress={() => setShowAddModal(true)}
          >
            <Plus size={20} color="white" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View className="flex-row items-center bg-gray-100 rounded-xl px-3 py-2 mb-3">
          <Search size={20} color="#666" />
          <TextInput
            className="flex-1 ml-2 text-gray-700"
            placeholder="Search employees..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      {/* Bulk Actions Bar */}
      {showBulkActions && (
        <View className="bg-blue-500 py-3 px-4 flex-row justify-between items-center">
          <Text className="text-white font-medium">
            {selectedEmployees.length} selected
          </Text>
        </View>
      )}

      {/* Loading State */}
      {loading && (
        <View className="flex-1 justify-center items-center">
          <Text className="text-gray-500">Loading employees...</Text>
        </View>
      )}

      {/* Error State */}
      {error && (
        <View className="flex-1 justify-center items-center px-4">
          <Text className="text-red-500 text-center mb-4">{error}</Text>
          <TouchableOpacity
            className="bg-blue-500 px-4 py-2 rounded-lg"
            onPress={fetchEmployees}
          >
            <Text className="text-white">Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Employee List */}
      {!loading && !error && (
        <FlatList
          data={filteredEmployees}
          renderItem={renderEmployeeCard}
          keyExtractor={(item) => item._id}
          className="px-4 pt-4"
          ListHeaderComponent={
            <View className="flex-row justify-between items-center mb-3">
              <Text className="text-gray-600 font-semibold">
                Total Employees: {filteredEmployees.length}
              </Text>
              <TouchableOpacity
                className="flex-row items-center"
                onPress={selectAllEmployees}
              >
                <Text className="text-blue-500 font-medium mr-1">
                  {selectedEmployees.length === filteredEmployees.length &&
                  filteredEmployees.length > 0
                    ? "Clear all"
                    : "Select all"}
                </Text>
              </TouchableOpacity>
            </View>
          }
          ListEmptyComponent={
            <View className="flex-1 justify-center items-center py-10">
              <User size={48} color="#ccc" />
              <Text className="text-gray-500 mt-2">No employees found</Text>
            </View>
          }
        />
      )}

      {/* Add Employee Modal */}
      <AddEmployee
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddEmployee={handleAddEmployee}
        departments={departments}
      />
    </View>
  );
};

export default EmployeeManagementScreen;
