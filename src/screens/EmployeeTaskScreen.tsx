import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
  SafeAreaView,
  StatusBar,
} from "react-native";
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Calendar,
  User,
  FileText,
} from "lucide-react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RootStackParamList } from "../navigation/AppNavigator";

interface Task {
  _id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string;
  createdAt: string;
  assignedTo: {
    _id: string;
    name: string;
  };
  createdBy: {
    _id: string;
    name: string;
  };
}

const EmployeeTaskScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [employeeName, setEmployeeName] = useState("");
  const [userProfile, setUserProfile] = useState<any>(null);

  const employeeId = (route.params as any)?.employeeId;

  const fetchEmployeeTasks = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/employee/${employeeId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();
      if (data.success) {
        setTasks(data.data);
      } else {
        Alert.alert("Error", "Failed to load tasks");
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
      Alert.alert("Error", "Failed to load tasks");
    }
  };

  const fetchEmployeeData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const response = await fetch(
        `https://employ-trac.onrender.com/employee/${employeeId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();
      if (data.success) {
        setEmployeeName(data.data.name);
        setUserProfile(data.data);
      }
    } catch (error) {
      console.error("Error fetching employee data:", error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    await Promise.all([fetchEmployeeData(), fetchEmployeeTasks()]);
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle size={18} color="#10B981" />;
      case "in_progress":
        return <Clock size={18} color="#3B82F6" />;
      case "pending":
        return <AlertCircle size={18} color="#F59E0B" />;
      case "cancelled":
        return <XCircle size={18} color="#EF4444" />;
      default:
        return <Clock size={18} color="#6B7280" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "#10B981";
      case "in_progress":
        return "#3B82F6";
      case "pending":
        return "#F59E0B";
      case "cancelled":
        return "#EF4444";
      default:
        return "#6B7280";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "#EF4444";
      case "medium":
        return "#F59E0B";
      case "low":
        return "#10B981";
      default:
        return "#6B7280";
    }
  };

  const renderTaskItem = ({ item }: { item: Task }) => (
    <TouchableOpacity
      style={{
        backgroundColor: "white",
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
      }}
      onPress={() => navigation.navigate('EmployeeTaskDetailScreen', { taskId: item._id })}
    >
      <View style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: 12,
      }}>
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text style={{ fontWeight: "700", color: "#111827", fontSize: 16, marginBottom: 4 }}>
            {item.title}
          </Text>
          {item.description && (
            <Text style={{ color: "#6B7280", fontSize: 14, lineHeight: 20 }}>
              {item.description.length > 100
                ? `${item.description.substring(0, 100)}...`
                : item.description}
            </Text>
          )}
        </View>
        <View style={{ alignItems: "flex-end" }}>
          {getStatusIcon(item.status)}
          <Text style={{
            fontWeight: "600",
            color: getStatusColor(item.status),
            fontSize: 12,
            marginTop: 4,
            textTransform: "capitalize"
          }}>
            {item.status.replace("_", " ")}
          </Text>
        </View>
      </View>

      <View style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
      }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Calendar size={14} color="#6B7280" />
          <Text style={{ color: "#6B7280", fontSize: 12, marginLeft: 4 }}>
            Due: {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : "No due date"}
          </Text>
        </View>
        <View style={{
          backgroundColor: `${getPriorityColor(item.priority)}20`,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 12,
        }}>
          <Text style={{
            color: getPriorityColor(item.priority),
            fontSize: 12,
            fontWeight: "600",
            textTransform: "capitalize"
          }}>
            {item.priority || "Normal"}
          </Text>
        </View>
      </View>

      <View style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: "#F3F4F6",
      }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <User size={14} color="#6B7280" />
          <Text style={{ color: "#6B7280", fontSize: 12, marginLeft: 4 }}>
            Assigned by: {item.createdBy?.name || "Unknown"}
          </Text>
        </View>
        <Text style={{ color: "#9CA3AF", fontSize: 12 }}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#F5F7FB", justifyContent: "center", alignItems: "center" }}>
        <StatusBar barStyle="light-content" backgroundColor="#6B4BDB" />
        <ActivityIndicator size="large" color="#6B4BDB" />
        <Text style={{ marginTop: 16, color: "#6B7280" }}>
          Loading tasks...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F5F7FB" }}>
      <StatusBar barStyle="light-content" backgroundColor="#6B4BDB" />

      <View style={{
        backgroundColor: "#7B61FF",
        paddingTop: 12,
        paddingBottom: 16,
        paddingHorizontal: 16,
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
      }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <TouchableOpacity
            style={{ flexDirection: "row", alignItems: "center" }}
            onPress={() => navigation.goBack()}
          >
            <ArrowLeft size={26} color="#FFFFFF" />
            <Text style={{
              color: "#FFFFFF",
              fontWeight: "600",
              marginLeft: 6,
              fontSize: 16,
            }}>
              Back
            </Text>
          </TouchableOpacity>
          <Text style={{ fontSize: 20, fontWeight: "700", color: "#FFFFFF" }}>
            {employeeName ? `${employeeName}'s Tasks` : "Employee Tasks"}
          </Text>
          <View style={{ width: 50 }} />
        </View>

        <View style={{
          backgroundColor: "white",
          borderRadius: 12,
          padding: 12,
          flexDirection: "row",
          alignItems: "center",
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.08,
          shadowRadius: 12,
          elevation: 4,
        }}>
          <Image
            source={{
              uri: userProfile?.profilePicture
                ? `https://employ-trac.onrender.com/${userProfile.profilePicture}`
                : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
            }}
            style={{ width: 50, height: 50, borderRadius: 25 }}
          />
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: "700", color: "#111827" }}>
              {userProfile?.name}
            </Text>
            <Text style={{ color: "#6B7280", fontSize: 14 }}>
              {userProfile?.position} • {userProfile?.department}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 16, paddingTop: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 16,
        }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: "#111827" }}>
            All Tasks ({tasks.length})
          </Text>
        </View>

        <View style={{
          backgroundColor: "white",
          borderRadius: 12,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 2,
        }}>
          {tasks.length > 0 ? (
            <FlatList
              data={tasks}
              renderItem={renderTaskItem}
              keyExtractor={(item) => item._id}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ padding: 16 }}
            />
          ) : (
            <View style={{
              justifyContent: "center",
              alignItems: "center",
              paddingVertical: 60,
            }}>
              <FileText size={48} color="#D1D5DB" />
              <Text style={{
                color: "#6B7280",
                textAlign: "center",
                marginTop: 16,
                fontSize: 16
              }}>
                No tasks found for this employee
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default EmployeeTaskScreen;
