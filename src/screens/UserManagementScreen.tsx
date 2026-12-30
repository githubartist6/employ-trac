import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  TextInput,
} from "react-native";
import {
  ChevronLeft,
  Plus,
  User,
  Edit,
  Trash2,
  Shield,
  Search,
  X,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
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

const COLORS = {
  navy: "#263B80",
  purple: "#7B61FF",
  violet: "#5B3BFF",
  blue: "#4F6BED",
  background: "#F4F6FC",
  lavender: "#EEF0FF",
  text: "#263247",
  muted: "#8791A5",
  border: "#E8ECF4",
  green: "#15803D",
  red: "#DC5454",
};

const getInitials = (name?: string) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const UserManagementScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "employee" | "other">(
    "all"
  );

  const fetchUsers = async () => {
    try {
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
    Haptics.selectionAsync();
    setRefreshing(true);
    fetchUsers();
  }, []);

  const employeeCount = useMemo(
    () => users.filter((u) => u.role?.toLowerCase() === "employee").length,
    [users]
  );

  const otherRolesCount = useMemo(
    () => users.filter((u) => u.role?.toLowerCase() !== "employee").length,
    [users]
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const isEmployee = u.role?.toLowerCase() === "employee";
      if (roleFilter === "employee" && !isEmployee) return false;
      if (roleFilter === "other" && isEmployee) return false;

      if (!q) return true;
      return (
        String(u.name || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q) ||
        String(u.role || "").toLowerCase().includes(q) ||
        String(u.department || "").toLowerCase().includes(q) ||
        String(u.position || "").toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const handleAddUser = () => {
    Haptics.selectionAsync();
    Alert.alert("Add User", "Please use the existing employee creation screen.");
  };

  const handleEditUser = (user: User) => {
    Haptics.selectionAsync();
    navigation.navigate("EmployeeDetails", {
      employeeId: user._id,
    });
  };

  const handleDeleteUser = (user: User) => {
    Haptics.selectionAsync();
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

              const response = await fetch(`${API_URL}/employee/${user._id}`, {
                method: "DELETE",
                headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                },
              });

              const result = await response.json();

              if (!response.ok) {
                throw new Error(result.message || "Delete failed");
              }

              setUsers((previousUsers) =>
                previousUsers.filter((u) => u._id !== user._id)
              );

              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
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

  const renderUserItem = ({ item }: { item: User }) => {
    const isEmployee = item.role?.toLowerCase() === "employee";

    return (
      <View
        className="bg-white rounded-2xl p-4 mb-3"
        style={{ borderWidth: 1, borderColor: COLORS.border }}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-2">
            <View
              className="w-12 h-12 rounded-2xl items-center justify-center mr-3"
              style={{
                backgroundColor: isEmployee ? COLORS.lavender : "#F3EEFF",
              }}
            >
              <Text
                className="text-sm font-bold"
                style={{ color: isEmployee ? COLORS.navy : COLORS.purple }}
              >
                {getInitials(item.name)}
              </Text>
            </View>

            <View className="flex-1">
              <Text
                className="text-base font-bold"
                style={{ color: COLORS.text }}
                numberOfLines={1}
              >
                {item.name}
              </Text>

              <Text
                className="text-xs mt-0.5"
                style={{ color: COLORS.muted }}
                numberOfLines={1}
              >
                {item.email}
              </Text>

              <View className="flex-row items-center flex-wrap mt-2">
                <View
                  className="px-2.5 py-0.5 rounded-full mr-2"
                  style={{
                    backgroundColor: isEmployee ? COLORS.lavender : "#F0EDFF",
                  }}
                >
                  <Text
                    className="text-[11px] font-bold capitalize"
                    style={{
                      color: isEmployee ? COLORS.navy : COLORS.purple,
                    }}
                  >
                    {item.role || "User"}
                  </Text>
                </View>

                {item.position ? (
                  <Text
                    className="text-xs"
                    style={{ color: COLORS.muted }}
                    numberOfLines={1}
                  >
                    {item.position}
                  </Text>
                ) : null}
              </View>

              {item.department ? (
                <Text
                  className="text-[11px] mt-1"
                  style={{ color: COLORS.muted }}
                  numberOfLines={1}
                >
                  Dept: {item.department}
                </Text>
              ) : null}
            </View>
          </View>

          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => handleEditUser(item)}
              activeOpacity={0.75}
              className="w-9 h-9 rounded-xl items-center justify-center mr-2"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Edit size={16} color={COLORS.purple} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleDeleteUser(item)}
              activeOpacity={0.75}
              className="w-9 h-9 rounded-xl items-center justify-center"
              style={{ backgroundColor: "#FDECEC" }}
            >
              <Trash2 size={16} color={COLORS.red} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1" style={{ backgroundColor: COLORS.background }}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.purple} />

      {/* Top Purple Inset Strip */}
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: insets.top + 80,
          backgroundColor: COLORS.purple,
        }}
      />

      {/* Curved Purple Header */}
      <View
        className="px-5 pb-5"
        style={{
          paddingTop: insets.top + 12,
          backgroundColor: COLORS.purple,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          overflow: "hidden",
        }}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-3">
            <TouchableOpacity
              onPress={() => {
                Haptics.selectionAsync();
                navigation.goBack();
              }}
              activeOpacity={0.75}
              className="w-10 h-10 rounded-xl items-center justify-center"
              style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
            >
              <ChevronLeft size={22} color="#FFFFFF" />
            </TouchableOpacity>

            <View className="ml-3.5 flex-1">
              <Text className="text-xl font-bold text-white">
                User Management
              </Text>
              <Text
                className="text-xs mt-0.5"
                style={{ color: "rgba(255,255,255,0.85)" }}
              >
                Roles, access & directory
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleAddUser}
            activeOpacity={0.8}
            className="flex-row items-center px-3.5 py-2.5 rounded-xl"
            style={{ backgroundColor: COLORS.navy }}
          >
            <Plus size={16} color="#FFFFFF" />
            <Text className="text-white font-bold text-xs ml-1">Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        style={{ backgroundColor: COLORS.background }}
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.purple}
          />
        }
      >
        {/* User Overview */}
        <View
          className="bg-white rounded-2xl p-5 mb-5"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <View className="flex-row items-center mb-4">
            <View
              className="w-10 h-10 rounded-xl items-center justify-center mr-3"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Shield size={20} color={COLORS.purple} />
            </View>
            <View>
              <Text className="text-base font-bold" style={{ color: COLORS.text }}>
                User Overview
              </Text>
              <Text className="text-xs mt-0.5" style={{ color: COLORS.muted }}>
                Workspace account summary
              </Text>
            </View>
          </View>

          <View className="flex-row">
            <View
              className="flex-1 rounded-xl p-3 mr-2 items-center"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Text className="text-xl font-bold" style={{ color: COLORS.navy }}>
                {users.length}
              </Text>
              <Text className="text-[11px] mt-0.5" style={{ color: COLORS.muted }}>
                Total Users
              </Text>
            </View>

            <View
              className="flex-1 rounded-xl p-3 mx-1 items-center"
              style={{ backgroundColor: "#F3EEFF" }}
            >
              <Text
                className="text-xl font-bold"
                style={{ color: COLORS.purple }}
              >
                {employeeCount}
              </Text>
              <Text className="text-[11px] mt-0.5" style={{ color: COLORS.muted }}>
                Employees
              </Text>
            </View>

            <View
              className="flex-1 rounded-xl p-3 ml-2 items-center"
              style={{ backgroundColor: "#F6F7FB" }}
            >
              <Text className="text-xl font-bold" style={{ color: COLORS.text }}>
                {otherRolesCount}
              </Text>
              <Text className="text-[11px] mt-0.5" style={{ color: COLORS.muted }}>
                Other Roles
              </Text>
            </View>
          </View>
        </View>

        {/* Search & Filter */}
        <View
          className="bg-white rounded-2xl p-4 mb-5"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <View
            className="flex-row items-center rounded-xl px-3 mb-3"
            style={{ backgroundColor: "#F5F6FA" }}
          >
            <Search size={18} color={COLORS.muted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by name, email, or role..."
              placeholderTextColor={COLORS.muted}
              className="flex-1 py-2.5 px-2.5 text-sm"
              style={{ color: COLORS.text }}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <X size={17} color={COLORS.muted} />
              </TouchableOpacity>
            )}
          </View>

          <View className="flex-row">
            {[
              { key: "all", label: "All" },
              { key: "employee", label: "Employees" },
              { key: "other", label: "Other Roles" },
            ].map((tab) => {
              const active = roleFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setRoleFilter(tab.key as any);
                  }}
                  className="mr-2 px-3.5 py-1.5 rounded-full"
                  style={{
                    backgroundColor: active ? COLORS.purple : COLORS.lavender,
                  }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: active ? "#FFFFFF" : COLORS.navy }}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Users List */}
        <View className="mb-4">
          <View className="flex-row items-center justify-between mb-3 px-1">
            <Text className="text-base font-bold" style={{ color: COLORS.text }}>
              Users List ({filteredUsers.length})
            </Text>
          </View>

          {loading ? (
            <View
              className="bg-white rounded-2xl py-10 items-center"
              style={{ borderWidth: 1, borderColor: COLORS.border }}
            >
              <ActivityIndicator size="large" color={COLORS.purple} />
              <Text className="text-xs mt-3" style={{ color: COLORS.muted }}>
                Loading users...
              </Text>
            </View>
          ) : filteredUsers.length === 0 ? (
            <View
              className="bg-white rounded-2xl py-10 items-center px-5"
              style={{ borderWidth: 1, borderColor: COLORS.border }}
            >
              <View
                className="w-12 h-12 rounded-2xl items-center justify-center"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <User size={24} color={COLORS.purple} />
              </View>
              <Text
                className="text-sm font-semibold mt-3"
                style={{ color: COLORS.text }}
              >
                No users found
              </Text>
              <Text
                className="text-xs mt-1 text-center"
                style={{ color: COLORS.muted }}
              >
                Try clearing your search or switching role filters.
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredUsers}
              renderItem={renderUserItem}
              keyExtractor={(item) => item._id}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false}
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
};

export default UserManagementScreen;