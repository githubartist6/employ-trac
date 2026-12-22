import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
} from "react-native";
import {
  ChevronLeft,
  Plus,
  User,
  Edit,
  Trash2,
  Shield,
  UserCheck,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "active" | "inactive";
}

const UserManagementScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [users, setUsers] = useState<User[]>([
    {
      id: "1",
      name: "John Doe",
      email: "john.doe@hrmasterpro.com",
      role: "Admin",
      status: "active",
    },
    {
      id: "2",
      name: "Jane Smith",
      email: "jane.smith@hrmasterpro.com",
      role: "Manager",
      status: "active",
    },
    {
      id: "3",
      name: "Bob Johnson",
      email: "bob.johnson@hrmasterpro.com",
      role: "Employee",
      status: "inactive",
    },
  ]);

  const handleAddUser = () => {
    Alert.alert("Add User", "Navigate to add user screen");
    // navigation.navigate('AddUser'); // Assuming you have an AddUser screen
  };

  const handleEditUser = (user: User) => {
    Alert.alert("Edit User", `Edit ${user.name}`);
    // navigation.navigate('EditUser', { userId: user.id });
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
          onPress: () => {
            setUsers(users.filter((u) => u.id !== user.id));
          },
        },
      ]
    );
  };

  const toggleUserStatus = (user: User) => {
    setUsers(
      users.map((u) =>
        u.id === user.id
          ? { ...u, status: u.status === "active" ? "inactive" : "active" }
          : u
      )
    );
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <View className="bg-white rounded-lg shadow-sm p-4 mb-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center flex-1">
          <View className="w-12 h-12 rounded-full bg-blue-100 items-center justify-center mr-4">
            <User size={24} color="#2196F3" />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-semibold text-gray-800">
              {item.name}
            </Text>
            <Text className="text-gray-600">{item.email}</Text>
            <Text className="text-sm text-gray-500">{item.role}</Text>
          </View>
        </View>
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => toggleUserStatus(item)}
            className={`px-3 py-1 rounded-full mr-2 ${
              item.status === "active" ? "bg-green-100" : "bg-red-100"
            }`}
          >
            <Text
              className={`text-sm font-medium ${
                item.status === "active" ? "text-green-800" : "text-red-800"
              }`}
            >
              {item.status}
            </Text>
          </TouchableOpacity>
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
      >
        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center">
              <Shield size={24} color="#2196F3" />
              <Text className="text-lg font-semibold text-gray-800 ml-3">
                User Overview
              </Text>
            </View>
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
                {users.filter((u) => u.status === "active").length}
              </Text>
              <Text className="text-gray-500 text-sm">Active</Text>
            </View>
            <View className="items-center">
              <Text className="text-2xl font-bold text-red-600">
                {users.filter((u) => u.status === "inactive").length}
              </Text>
              <Text className="text-gray-500 text-sm">Inactive</Text>
            </View>
          </View>
        </View>

        <View className="bg-white rounded-xl shadow-sm p-6">
          <Text className="text-lg font-semibold text-gray-800 mb-4">
            Users List
          </Text>
          <FlatList
            data={users}
            renderItem={renderUserItem}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default UserManagementScreen;
