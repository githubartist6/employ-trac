
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import {
  ChevronLeft,
  Plus,
  User,
  Edit,
  Trash2,
  Shield,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  position?: string;
  department?: string;
}

const API_URL = "https://employ-trac.onrender.com";

const UserManagementScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchUsers = async () => {
    try {
      // Admin login token
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Session Expired", "Please login again.");
        return;
      }

      const response = await fetch(`${API_URL}/employee/`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to fetch users");
      }

      setUsers(result.data || []);
    } catch (error: any) {
      console.log("Fetch users error:", error);
      Alert.alert(
        "Error",
        error.message || "Unable to fetch users. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchUsers();
  }, []);

  const handleAddUser = () => {
    Alert.alert("Add User", "Please use the existing employee creation screen.");
  };

 const handleEditUser = (user: User) => {
  navigation.navigate("EmployeeDetails", {
    employeeId: user._id,
  });
};

  const handleDeleteUser = (user: User) => {
    Alert.alert(
      "Delete User",
      `Are you sure you want to delete ${user.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("token");

              if (!token) {
                Alert.alert("Session Expired", "Please login again.");
                return;
              }

              const response = await fetch(
                `${API_URL}/employee/${user._id}`,
                {
                  method: "DELETE",
                  headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                  },
                }
              );

              const result = await response.json();

              if (!response.ok) {
                throw new Error(result.message || "Delete failed");
              }

              setUsers((previousUsers) =>
                previousUsers.filter((u) => u._id !== user._id)
              );

              Alert.alert("Success", "Employee deleted successfully.");
            } catch (error: any) {
              Alert.alert(
                "Delete Failed",
                error.message || "Unable to delete employee."
              );
            }
          },
        },
      ]
    );
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <View className="bg-white rounded-lg shadow-sm p-4 mb-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1 mr-2">
          <View className="w-12 h-12 rounded-full bg-blue-100 items-center justify-center mr-3">
            <User size={24} color="#2196F3" />
          </View>

          <View className="flex-1">
            <Text className="text-lg font-semibold text-gray-800">
              {item.name}
            </Text>

            <Text className="text-gray-600" numberOfLines={1}>
              {item.email}
            </Text>

            <Text className="text-sm text-blue-600 capitalize mt-1">
              {item.role}
            </Text>

            {item.position ? (
              <Text className="text-sm text-gray-500">
                {item.position}
              </Text>
            ) : null}

            {item.department ? (
              <Text className="text-xs text-gray-400">
                {item.department}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => handleEditUser(item)}
            className="p-2 bg-blue-100 rounded-lg mr-2"
          >
            <Edit size={16} color="#2196F3" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleDeleteUser(item)}
            className="p-2 bg-red-100 rounded-lg"
          >
            <Trash2 size={16} color="#F44336" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-row items-center justify-between px-4 py-4 bg-white border-b border-gray-200">
        <View className="flex-row items-center">
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color="#2196F3" />
          </TouchableOpacity>

          <Text className="text-xl font-bold text-gray-800 ml-4">
            User Management
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleAddUser}
          className="bg-blue-500 rounded-lg px-4 py-2"
        >
          <View className="flex-row items-center">
            <Plus size={16} color="#FFFFFF" />
            <Text className="text-white font-semibold ml-1">Add</Text>
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
      >
        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <View className="flex-row items-center mb-4">
            <Shield size={24} color="#2196F3" />
            <Text className="text-lg font-semibold text-gray-800 ml-3">
              User Overview
            </Text>
          </View>

          <View className="flex-row justify-around">
            <View className="items-center">
              <Text className="text-2xl font-bold text-gray-800">
                {users.length}
              </Text>
              <Text className="text-gray-500 text-sm">Total Users</Text>
            </View>

            <View className="items-center">
              <Text className="text-2xl font-bold text-green-600">
                {users.filter((u) => u.role?.toLowerCase() === "employee").length}
              </Text>
              <Text className="text-gray-500 text-sm">Employees</Text>
            </View>

            <View className="items-center">
              <Text className="text-2xl font-bold text-blue-600">
                {users.filter((u) => u.role?.toLowerCase() !== "employee").length}
              </Text>
              <Text className="text-gray-500 text-sm">Other Roles</Text>
            </View>
          </View>
        </View>

        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <Text className="text-lg font-semibold text-gray-800 mb-4">
            Users List ({users.length})
          </Text>

          {loading ? (
            <View className="py-10 items-center">
              <ActivityIndicator size="large" color="#2196F3" />
              <Text className="text-gray-500 mt-3">
                Loading users...
              </Text>
            </View>
          ) : users.length === 0 ? (
            <View className="py-10 items-center">
              <User size={40} color="#9CA3AF" />
              <Text className="text-gray-500 mt-3">
                No users found.
              </Text>
            </View>
          ) : (
            <FlatList
              data={users}
              renderItem={renderUserItem}
              keyExtractor={(item) => item._id}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default UserManagementScreen;
