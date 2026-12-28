import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
  Image,
  Linking,
} from "react-native";
import { CommonActions } from "@react-navigation/native";
import { Bell, User, LogOut, Edit, Save, X } from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import SecurityAndPolicy from "../components/SecurityAndPolicy";
import ProfileInformation from "../components/ProfileInformation";
import * as ImagePicker from "expo-image-picker";

interface ProfileData {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  position?: string;
  department?: string;
  address?: string;
  profilePicture?: string;
}

const SettingsScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfileData, setEditedProfileData] =
    useState<ProfileData | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [leaveUsed, setLeaveUsed] = useState(0);
  const [attendancePercent, setAttendancePercent] = useState(0);
  const [pendingTasks, setPendingTasks] = useState(0);

  const fetchProfile = async (isRefreshing = false) => {
    try {
      if (isRefreshing) {
        setRefreshing(true);
      }

      const token = await AsyncStorage.getItem("token");
      if (token) {
        const response = await axios.get(
          `https://employ-trac.onrender.com/employee/dashboard`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setProfileData(response.data.data.profile);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      if (isRefreshing) {
        setRefreshing(false);
      } else {
        setLoading(false);
      }
    }
  };

  const fetchLeaveBalance = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (token) {
        const response = await axios.get(
          `https://employ-trac.onrender.com/leave/balance`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const balance = response.data.data;
        const totalUsed = balance.currentYearTotalUsed || 0;
        setLeaveUsed(totalUsed);
      }
    } catch (error) {
      console.error("Error fetching leave balance:", error);
    }
  };

  const fetchAttendancePercent = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (token) {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        const response = await axios.get(
          `https://employ-trac.onrender.com/attendance/my?startDate=${
            startOfMonth.toISOString().split("T")[0]
          }&endDate=${endOfMonth.toISOString().split("T")[0]}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        const attendances = response.data.data;
        const totalDays = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0
        ).getDate();
        const presentDays = attendances.filter(
          (att: any) => att.status === "present"
        ).length;
        const percent =
          totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;
        setAttendancePercent(percent);
      }
    } catch (error) {
      console.error("Error fetching attendance:", error);
    }
  };

  const fetchPendingTasks = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (token) {
        const response = await axios.get(`https://employ-trac.onrender.com/tasks/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const tasks = response.data;
        const pending = tasks.filter(
          (task: any) =>
            task.status === "To Do" || task.status === "In Progress"
        ).length;
        setPendingTasks(pending);
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchLeaveBalance();
    fetchAttendancePercent();
    fetchPendingTasks();
  }, []);

  useEffect(() => {
    if (profileData) {
      setEditedProfileData({ ...profileData });
    }
  }, [profileData]);

  const toggleNotifications = () =>
    setNotificationsEnabled((previousState) => !previousState);

  const toggleEmailNotifications = () =>
    setEmailNotifications((previousState) => !previousState);
  const togglePushNotifications = () =>
    setPushNotifications((previousState) => !previousState);

 const handleLogout = () => {
  Alert.alert(
    "Logout",
    "Are you sure you want to logout?",
    [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await AsyncStorage.multiRemove([
              "token",
              "user",
              "employee",
              "admin",
            ]);

            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: "EmployeeLogin" }],
              })
            );
          } catch (error) {
            console.error("Logout error:", error);
            Alert.alert("Error", "Unable to logout. Please try again.");
          }
        },
      },
    ]
  );
};

  const onRefresh = () => {
    fetchProfile(true);
    fetchLeaveBalance();
    fetchAttendancePercent();
    fetchPendingTasks();
  };

  const startEditing = () => {
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditedProfileData(profileData ? { ...profileData } : null);
    setSelectedImage(null);
  };

  const selectImage = async () => {
    // Request permission to access media library
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert(
        "Permission required",
        "Permission to access camera roll is required!"
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  const saveProfile = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token || !profileData) return;

      const formData = new FormData();
      if (editedProfileData) {
        Object.keys(editedProfileData).forEach((key) => {
          if (key !== "_id" && editedProfileData[key as keyof ProfileData]) {
            formData.append(
              key,
              editedProfileData[key as keyof ProfileData] as string
            );
          }
        });
      }
      if (selectedImage) {
        formData.append("profilePicture", {
          uri: selectedImage,
          type: "image/jpeg",
          name: "profile.jpg",
        } as any);
      }

      const response = await axios.put(
        `https://employ-trac.onrender.com/employee/${profileData._id}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (response.data.success) {
        setProfileData(response.data.data);
        setIsEditing(false);
        setSelectedImage(null);
        Alert.alert("Success", "Profile updated successfully");
      }
    } catch (error: any) {
  if (error.response?.status === 403) {
  Alert.alert(
    "Permission Denied",
    "Only Admin can do this.",
    [
      {
        text: "OK",
        onPress: () => {
          setIsEditing(false);
        },
      },
    ]
  );
} else {
  Alert.alert(
    "Update Failed",
    error.response?.data?.message || "Failed to update profile."
  );
}

}
  };

  const handleCall = (phone?: string) => {
    if (phone) {
      Linking.openURL(`tel:${phone}`);
    }
  };

  const handleEmail = (email?: string) => {
    if (email) {
      Linking.openURL(`mailto:${email}`);
    }
  };

  const handleOpenLocation = (url?: string) => {
    if (url) {
      Linking.openURL(url);
    } else if (profileData?.address) {
      // Fallback to search for the address in maps
      const encodedAddress = encodeURIComponent(profileData.address);
      Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`
      );
    }
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-gray-50">
        <ActivityIndicator size="large" color="#2196F3" />
        <Text className="mt-4 text-gray-600">Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-gray-50"
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Header */}
      <SafeAreaView
        style={{ backgroundColor: "#7B61FF" }}
        className="p-6 rounded-b-3xl shadow-sm"
      >
        <View className="items-center mb-4">
          <View className="w-24 h-24 rounded-full bg-blue-100 items-center justify-center mb-4">
            {profileData?.profilePicture ? (
              <Image
                source={{
                  uri: `https://employ-trac.onrender.com/${profileData.profilePicture}`,
                }}
                className="w-24 h-24 rounded-full"
              />
            ) : (
              <User size={48} color="#2196F3" />
            )}
          </View>
          <Text className="text-2xl font-bold text-white">
            {profileData?.name}
          </Text>
          <Text className="text-white mt-1">{profileData?.position}</Text>
          <Text className="text-white text-sm">{profileData?.department}</Text>
        </View>

        <View className="flex-row justify-around pt-4 border-t border-gray-100">
          <View className="items-center">
            <Text className="text-lg font-semibold text-white">
              {leaveUsed}
            </Text>
            <Text className="text-white text-sm">Leaves</Text>
          </View>
          <View className="items-center">
            <Text className="text-lg font-semibold text-white">
              {attendancePercent}%
            </Text>
            <Text className="text-white text-sm">Attendance</Text>
          </View>
          <View className="items-center">
            <Text className="text-lg font-semibold text-white">
              {pendingTasks}
            </Text>
            <Text className="text-white text-sm">Tasks</Text>
          </View>
        </View>
      </SafeAreaView>

      {/* Settings Sections */}
      <View className="mt-6 px-4">
        {/* Profile Information */}
        {isEditing ? (
          <View className="bg-white rounded-xl shadow-sm mb-6">
            <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
              <View className="flex-row items-center">
                <User size={24} color="#2196F3" className="mr-6 gap-4" />
                <Text className="text-gray-600 font-semibold text-xl ml-4">
                  Edit Profile
                </Text>
              </View>
            </View>
            <View className="p-4">
              <View className="mb-4">
                <Text className="text-gray-600 mb-2">Name</Text>
                <TextInput
                  className="border border-gray-300 rounded-lg p-3"
                  value={editedProfileData?.name || ""}
                  onChangeText={(text) =>
                    setEditedProfileData((prev) =>
                      prev ? { ...prev, name: text } : null
                    )
                  }
                />
              </View>
              <View className="mb-4">
                <Text className="text-gray-600 mb-2">Email</Text>
                <Text className="border border-gray-300 rounded-lg p-3 bg-gray-100 text-gray-700">
                  {editedProfileData?.email || ""}
                </Text>
              </View>
              <View className="mb-4">
                <Text className="text-gray-600 mb-2">Phone</Text>
                <TextInput
                  className="border border-gray-300 rounded-lg p-3"
                  value={editedProfileData?.phone || ""}
                  onChangeText={(text) =>
                    setEditedProfileData((prev) =>
                      prev ? { ...prev, phone: text } : null
                    )
                  }
                  keyboardType="phone-pad"
                />
              </View>
              <View className="mb-4">
                <Text className="text-gray-600 mb-2">Position</Text>
                <Text className="border border-gray-300 rounded-lg p-3 bg-gray-100 text-gray-700">
                  {editedProfileData?.position || ""}
                </Text>
              </View>
              <View className="mb-4">
                <Text className="text-gray-600 mb-2">Department</Text>
                <TextInput
                  className="border border-gray-300 rounded-lg p-3"
                  value={editedProfileData?.department || ""}
                  onChangeText={(text) =>
                    setEditedProfileData((prev) =>
                      prev ? { ...prev, department: text } : null
                    )
                  }
                />
              </View>
              <View className="mb-4">
                <Text className="text-gray-600 mb-2">Address</Text>
                <TextInput
                  className="border border-gray-300 rounded-lg p-3"
                  value={editedProfileData?.address || ""}
                  onChangeText={(text) =>
                    setEditedProfileData((prev) =>
                      prev ? { ...prev, address: text } : null
                    )
                  }
                />
              </View>
              <View className="mb-4">
                <Text className="text-gray-600 mb-2">Profile Picture</Text>
                <TouchableOpacity
                  onPress={selectImage}
                  className="border border-gray-300 rounded-lg p-3 bg-gray-50"
                >
                  <Text className="text-gray-600">
                    {selectedImage ? "Image selected" : "Select Image"}
                  </Text>
                </TouchableOpacity>
                {selectedImage && (
                  <Image
                    source={{ uri: selectedImage }}
                    className="w-20 h-20 rounded-lg mt-2"
                  />
                )}
              </View>
              <View className="flex-row justify-between">
                <TouchableOpacity
                  onPress={cancelEditing}
                  className="flex-1 mr-2 bg-gray-300 rounded-lg p-3 items-center"
                >
                  <Text className="text-gray-700 font-semibold">Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={saveProfile}
                  className="flex-1 ml-2 bg-blue-500 rounded-lg p-3 items-center"
                >
                  <Text className="text-white font-semibold">Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          <ProfileInformation
            profileData={profileData}
            onEdit={startEditing}
            onCall={handleCall}
            onEmail={handleEmail}
            onOpenLocation={handleOpenLocation}
          />
        )}

        {/* Notifications */}
        <View className="bg-white rounded-xl shadow-sm mb-6">
          <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
            <View className="flex-row items-center">
              <Bell size={20} color="#2196F3" className="mr-3" />
              <Text className="text-gray-800 text-medium font-semibold ml-2">
                Notifications
              </Text>
            </View>
            <Switch
              trackColor={{ false: "#E0E0E0", true: "#2196F3" }}
              thumbColor={notificationsEnabled ? "#FFFFFF" : "#F4F3F4"}
              ios_backgroundColor="#E0E0E0"
              onValueChange={toggleNotifications}
              value={notificationsEnabled}
            />
          </View>

          {notificationsEnabled && (
            <View className="p-4">
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-gray-600">Email Notifications</Text>
                <Switch
                  trackColor={{ false: "#E0E0E0", true: "#2196F3" }}
                  thumbColor={emailNotifications ? "#FFFFFF" : "#F4F3F4"}
                  ios_backgroundColor="#E0E0E0"
                  onValueChange={toggleEmailNotifications}
                  value={emailNotifications}
                />
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-gray-600">Push Notifications</Text>
                <Switch
                  trackColor={{ false: "#E0E0E0", true: "#2196F3" }}
                  thumbColor={pushNotifications ? "#FFFFFF" : "#F4F3F4"}
                  ios_backgroundColor="#E0E0E0"
                  onValueChange={togglePushNotifications}
                  value={pushNotifications}
                />
              </View>
            </View>
          )}
        </View>

        {/* Security & Privacy */}
        <SecurityAndPolicy />

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          className="flex-row items-center justify-center bg-white rounded-xl shadow-sm p-4 mb-6"
        >
          <LogOut size={20} color="#F44336" className="mr-3" />
          <Text className="text-red-500 font-medium ml-2">Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default SettingsScreen;
