import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
  TextInput,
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
  MapPin,
  Tag,
  Send,
} from "lucide-react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface Comment {
  _id: string;
  author: {
    _id: string;
    name: string;
  };
  content: string;
  createdAt: string;
}

interface Task {
  _id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  dueDate: string;
  createdAt: string;
  progress: number;
  assignedTo: {
    _id: string;
    name: string;
  };
  createdBy: {
    _id: string;
    name: string;
  };
  comments: Comment[];
}

const EmployeeTaskDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  const taskId = (route.params as any)?.taskId;

  const fetchTaskDetails = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/${taskId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      const data = await response.json();
      if (data.success) {
        setTask(data.data);
      } else {
        Alert.alert("Error", "Failed to load task details");
      }
    } catch (error) {
      console.error("Error fetching task details:", error);
      Alert.alert("Error", "Failed to load task details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTaskDetails();
    fetchComments();
  }, []);

  // Polling for real-time progress updates
  useEffect(() => {
    const interval = setInterval(() => {
      fetchTaskDetails();
    }, 5000); // Fetch every 5 seconds

    return () => clearInterval(interval);
  }, []);

  const fetchComments = async () => {
    try {
      setLoadingComments(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/${taskId}/comments`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setComments(data);
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoadingComments(false);
    }
  };

  const submitComment = async () => {
    if (!comment.trim()) return;

    try {
      setSubmittingComment(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/${taskId}/comments`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ content: comment.trim() }),
        }
      );

      if (response.ok) {
        setComment("");
        fetchComments(); // Refresh comments
      } else {
        const errorText = await response.text();
        console.error("Failed to submit comment:", response.status, errorText);
        Alert.alert("Error", `Failed to submit comment: ${response.status} - ${errorText}`);
      }
    } catch (error) {
      console.error("Error submitting comment:", error);
      Alert.alert("Error", "Failed to submit comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle size={24} color="#10B981" />;
      case "in_progress":
        return <Clock size={24} color="#3B82F6" />;
      case "pending":
        return <AlertCircle size={24} color="#F59E0B" />;
      case "cancelled":
        return <XCircle size={24} color="#EF4444" />;
      default:
        return <Clock size={24} color="#6B7280" />;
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

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#F5F7FB", justifyContent: "center", alignItems: "center" }}>
        <StatusBar barStyle="light-content" backgroundColor="#6B4BDB" />
        <ActivityIndicator size="large" color="#6B4BDB" />
        <Text style={{ marginTop: 16, color: "#6B7280" }}>
          Loading task details...
        </Text>
      </SafeAreaView>
    );
  }

  if (!task) {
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
        </View>
        <View style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: 20,
        }}>
          <FileText size={64} color="#D1D5DB" />
          <Text style={{
            color: "#6B7280",
            textAlign: "center",
            marginTop: 16,
            fontSize: 18,
            fontWeight: "600",
          }}>
            Task not found
          </Text>
          <Text style={{
            color: "#9CA3AF",
            textAlign: "center",
            marginTop: 8,
            fontSize: 14,
          }}>
            The task you're looking for doesn't exist or has been removed.
          </Text>
        </View>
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

        <View style={{ marginTop: 16 }}>
          <Text style={{
            fontSize: 24,
            fontWeight: "700",
            color: "#FFFFFF",
            marginBottom: 8,
          }}>
            Task Details
          </Text>
          <Text style={{
            fontSize: 16,
            color: "#E0E7FF",
          }}>
            {task.title}
          </Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, paddingHorizontal: 16, paddingTop: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Status and Priority */}
        <View style={{
          backgroundColor: "white",
          borderRadius: 12,
          padding: 16,
          marginBottom: 16,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
          elevation: 2,
        }}>
          <View style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
          }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {getStatusIcon(task.status)}
              <Text style={{
                fontWeight: "600",
                color: getStatusColor(task.status),
                fontSize: 16,
                marginLeft: 8,
                textTransform: "capitalize"
              }}>
                {task.status.replace("_", " ")}
              </Text>
            </View>
            <View style={{
              backgroundColor: `${getPriorityColor(task.priority)}20`,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 16,
            }}>
              <Text style={{
                color: getPriorityColor(task.priority),
                fontSize: 14,
                fontWeight: "600",
                textTransform: "capitalize"
              }}>
                {task.priority || "Normal"} Priority
              </Text>
            </View>
          </View>

          {/* Task Progress Bar */}
          <View style={{ marginBottom: 16 }}>
            <View style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 8,
            }}>
              <Text style={{
                fontSize: 14,
                fontWeight: "600",
                color: "#374151",
              }}>
                Progress
              </Text>
              <Text style={{
                fontSize: 14,
                fontWeight: "600",
                color: getStatusColor(task.status),
              }}>
                {task.progress || 0}%
              </Text>
            </View>
            <View style={{
              height: 8,
              backgroundColor: "#E5E7EB",
              borderRadius: 4,
              overflow: "hidden",
            }}>
              <View style={{
                height: "100%",
                width: `${task.progress || 0}%`,
                backgroundColor: getStatusColor(task.status),
                borderRadius: 4,
              }} />
            </View>
          </View>

          <View style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Calendar size={16} color="#6B7280" />
              <Text style={{ color: "#6B7280", fontSize: 14, marginLeft: 6 }}>
                Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"}
              </Text>
            </View>
            <Text style={{ color: "#9CA3AF", fontSize: 12 }}>
              Created: {new Date(task.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>

        {/* Description */}
        <View style={{
          backgroundColor: "white",
          borderRadius: 12,
          padding: 16,
          marginBottom: 16,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
          elevation: 2,
        }}>
          <Text style={{
            fontSize: 18,
            fontWeight: "700",
            color: "#111827",
            marginBottom: 12,
          }}>
            Description
          </Text>
          <Text style={{
            color: "#6B7280",
            fontSize: 16,
            lineHeight: 24,
          }}>
            {task.description || "No description provided."}
          </Text>
        </View>

        {/* Assignment Details */}
        <View style={{
          backgroundColor: "white",
          borderRadius: 12,
          padding: 16,
          marginBottom: 16,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
          elevation: 2,
        }}>
          <Text style={{
            fontSize: 18,
            fontWeight: "700",
            color: "#111827",
            marginBottom: 16,
          }}>
            Assignment Details
          </Text>

          <View style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 12,
          }}>
            <User size={16} color="#6B7280" />
            <Text style={{ color: "#6B7280", fontSize: 14, marginLeft: 8 }}>
              Assigned To: {task.createdBy?.name || "Unknown"}
            </Text>
          </View>
        </View>

        {/* Comments */}
        <View style={{
          backgroundColor: "white",
          borderRadius: 12,
          padding: 16,
          marginBottom: 16,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
          elevation: 2,
        }}>
          <Text style={{
            fontSize: 18,
            fontWeight: "700",
            color: "#111827",
            marginBottom: 12,
          }}>
            Comments ({comments.length})
          </Text>
          {loadingComments ? (
            <ActivityIndicator
              size="small"
              color="#6B4BDB"
              style={{ marginVertical: 10 }}
            />
          ) : (
            <View style={{ maxHeight: 400 }}>
              {comments.map((item) => (
                <View key={item._id} style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  marginBottom: 12,
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  backgroundColor: "#F9FAFB",
                  borderRadius: 10,
                }}>
                  <View style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    backgroundColor: "#FFEFEF",
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: 10,
                  }}>
                    <Text style={{
                      fontSize: 14,
                      fontWeight: "800",
                      color: "#D32F2F",
                    }}>
                      {item.author?.name
                        ? item.author.name.charAt(0).toUpperCase()
                        : "?"}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 4,
                    }}>
                      <Text style={{
                        fontSize: 14,
                        fontWeight: "700",
                        color: "#374151",
                      }}>
                        {item.author?.name || "Unknown"}
                      </Text>
                      <Text style={{
                        fontSize: 12,
                        color: "#6B7280",
                      }}>
                        {new Date(item.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text style={{
                      fontSize: 14,
                      color: "#37474F",
                      lineHeight: 18,
                    }}>
                      {item.content}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
          <View style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            backgroundColor: "#F6FBFA",
            borderRadius: 12,
            padding: 10,
          }}>
            <View style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              backgroundColor: "#FFEFEF",
              alignItems: "center",
              justifyContent: "center",
            }}>
              <Text style={{
                fontSize: 14,
                fontWeight: "800",
                color: "#D32F2F",
              }}>
                Y
              </Text>
            </View>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Write a comment..."
              placeholderTextColor="#9E9E9E"
              style={{
                flex: 1,
                minHeight: 36,
                maxHeight: 100,
                paddingVertical: 8,
                paddingHorizontal: 12,
                fontSize: 14,
                color: "#111827",
              }}
              multiline
            />
            <TouchableOpacity
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                backgroundColor: submittingComment ? "#BDBDBD" : "#6B4BDB",
                alignItems: "center",
                justifyContent: "center",
              }}
              onPress={submitComment}
              disabled={submittingComment || !comment.trim()}
            >
              {submittingComment ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Send size={16} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default EmployeeTaskDetailScreen;
