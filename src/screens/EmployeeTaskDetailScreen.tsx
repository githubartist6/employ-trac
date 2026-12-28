
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StatusBar,
  TextInput,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import {
  ArrowLeft,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Calendar,
  User,
  FileText,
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

  // Fetch Task Details
  const fetchTaskDetails = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Error", "Please login again.");
        setLoading(false);
        return;
      }

      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/${taskId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok && data.success) {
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

  // Fetch Comments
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
        setComments(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    } finally {
      setLoadingComments(false);
    }
  };

  useEffect(() => {
    fetchTaskDetails();
    fetchComments();
  }, []);

  // Refresh task progress every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchTaskDetails();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Submit Comment
  const submitComment = async () => {
    if (!comment.trim()) return;

    try {
      setSubmittingComment(true);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Error", "Please login again.");
        return;
      }

      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/${taskId}/comments`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content: comment.trim(),
          }),
        }
      );

      if (response.ok) {
        setComment("");
        await fetchComments();
      } else {
        const errorText = await response.text();

        console.error(
          "Failed to submit comment:",
          response.status,
          errorText
        );

        Alert.alert(
          "Error",
          `Failed to submit comment: ${response.status} - ${errorText}`
        );
      }
    } catch (error) {
      console.error("Error submitting comment:", error);
      Alert.alert("Error", "Failed to submit comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  // Status Icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle size={23} color="#34C759" />;

      case "in_progress":
        return <Clock size={23} color="#2196F3" />;

      case "pending":
        return <AlertCircle size={23} color="#F59E0B" />;

      case "cancelled":
        return <XCircle size={23} color="#EF4444" />;

      default:
        return <Clock size={23} color="#6B7280" />;
    }
  };

  // Status Color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "#34C759";

      case "in_progress":
        return "#2196F3";

      case "pending":
        return "#F59E0B";

      case "cancelled":
        return "#EF4444";

      default:
        return "#6B7280";
    }
  };

  // Priority Color
  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case "high":
        return "#EF4444";

      case "medium":
        return "#F59E0B";

      case "low":
        return "#34C759";

      default:
        return "#6B7280";
    }
  };

  // Common Header
  const renderHeader = () => (
    <View
      style={{
        backgroundColor: "#7B61FF",
        paddingTop: 12,
        paddingBottom: 20,
        paddingHorizontal: 18,
        borderBottomLeftRadius: 25,
        borderBottomRightRadius: 25,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.7}
        style={{
          flexDirection: "row",
          alignItems: "center",
        }}
        onPress={() => navigation.goBack()}
      >
        <ArrowLeft size={25} color="#FFFFFF" />

        <Text
          style={{
            color: "#FFFFFF",
            fontWeight: "700",
            marginLeft: 7,
            fontSize: 16,
          }}
        >
          Back
        </Text>
      </TouchableOpacity>

      <View style={{ marginTop: 18 }}>
        <Text
          style={{
            fontSize: 24,
            fontWeight: "800",
            color: "#FFFFFF",
            marginBottom: 7,
          }}
        >
          Task Details
        </Text>

        {task && (
          <Text
            numberOfLines={2}
            style={{
              fontSize: 15,
              color: "#EDE9FF",
              lineHeight: 22,
            }}
          >
            {task.title}
          </Text>
        )}
      </View>
    </View>
  );

  // Loading Screen
  if (loading) {
    return (
      <SafeAreaView
        edges={["top"]}
        style={{
          flex: 1,
          backgroundColor: "#7B61FF",
        }}
      >
        <StatusBar
          backgroundColor="#7B61FF"
          barStyle="light-content"
        />

        <View
          style={{
            flex: 1,
            backgroundColor: "#F6F7FB",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <ActivityIndicator
            size="large"
            color="#7B61FF"
          />

          <Text
            style={{
              marginTop: 16,
              color: "#6B7280",
              fontSize: 14,
              fontWeight: "500",
            }}
          >
            Loading task details...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Task Not Found
  if (!task) {
    return (
      <SafeAreaView
        edges={["top"]}
        style={{
          flex: 1,
          backgroundColor: "#7B61FF",
        }}
      >
        <StatusBar
          backgroundColor="#7B61FF"
          barStyle="light-content"
        />

        <View
          style={{
            flex: 1,
            backgroundColor: "#F6F7FB",
          }}
        >
          {renderHeader()}

          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              paddingHorizontal: 25,
            }}
          >
            <View
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: "#F4F0FF",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <FileText size={45} color="#7B61FF" />
            </View>

            <Text
              style={{
                color: "#111827",
                textAlign: "center",
                marginTop: 18,
                fontSize: 19,
                fontWeight: "800",
              }}
            >
              Task not found
            </Text>

            <Text
              style={{
                color: "#9CA3AF",
                textAlign: "center",
                marginTop: 8,
                fontSize: 14,
                lineHeight: 21,
              }}
            >
              The task you're looking for doesn't exist or has been removed.
            </Text>

            <TouchableOpacity
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}
              style={{
                marginTop: 22,
                backgroundColor: "#6B46FF",
                paddingHorizontal: 25,
                paddingVertical: 12,
                borderRadius: 12,
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "700",
                  fontSize: 14,
                }}
              >
                Go Back
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={{
        flex: 1,
        backgroundColor: "#7B61FF",
      }}
    >
      <StatusBar
        backgroundColor="#7B61FF"
        barStyle="light-content"
      />

      <View
        style={{
          flex: 1,
          backgroundColor: "#F6F7FB",
        }}
      >
        {renderHeader()}

        <ScrollView
          style={{
            flex: 1,
            paddingHorizontal: 16,
            paddingTop: 18,
          }}
          contentContainerStyle={{
            paddingBottom: 30,
          }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Status and Priority */}
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 18,
              padding: 17,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: "#F1F0F8",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.05,
              shadowRadius: 5,
              elevation: 2,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 18,
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                {getStatusIcon(task.status)}

                <Text
                  style={{
                    fontWeight: "700",
                    color: getStatusColor(task.status),
                    fontSize: 15,
                    marginLeft: 8,
                    textTransform: "capitalize",
                  }}
                >
                  {task.status.replace("_", " ")}
                </Text>
              </View>

              <View
                style={{
                  backgroundColor: `${getPriorityColor(task.priority)}18`,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 20,
                }}
              >
                <Text
                  style={{
                    color: getPriorityColor(task.priority),
                    fontSize: 12,
                    fontWeight: "700",
                    textTransform: "capitalize",
                  }}
                >
                  {task.priority || "Normal"} Priority
                </Text>
              </View>
            </View>

            {/* Progress */}
            <View style={{ marginBottom: 18 }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 9,
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "700",
                    color: "#374151",
                  }}
                >
                  Task Progress
                </Text>

                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "800",
                    color: "#6B46FF",
                  }}
                >
                  {task.progress || 0}%
                </Text>
              </View>

              <View
                style={{
                  height: 9,
                  backgroundColor: "#F0EDFA",
                  borderRadius: 10,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    height: "100%",
                    width: `${Math.min(
                      100,
                      Math.max(0, task.progress || 0)
                    )}%`,
                    backgroundColor: "#6B46FF",
                    borderRadius: 10,
                  }}
                />
              </View>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                borderTopWidth: 1,
                borderTopColor: "#F1F0F8",
                paddingTop: 13,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                }}
              >
                <Calendar size={15} color="#9CA3AF" />

                <Text
                  style={{
                    color: "#6B7280",
                    fontSize: 12,
                    marginLeft: 6,
                  }}
                >
                  Due:{" "}
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString()
                    : "No due date"}
                </Text>
              </View>

              <Text
                style={{
                  color: "#9CA3AF",
                  fontSize: 11,
                }}
              >
                Created:{" "}
                {task.createdAt
                  ? new Date(task.createdAt).toLocaleDateString()
                  : "N/A"}
              </Text>
            </View>
          </View>

          {/* Description */}
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 18,
              padding: 17,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: "#F1F0F8",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.05,
              shadowRadius: 5,
              elevation: 2,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 13,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: "#F4F0FF",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 10,
                }}
              >
                <FileText size={17} color="#6B46FF" />
              </View>

              <Text
                style={{
                  fontSize: 17,
                  fontWeight: "800",
                  color: "#111827",
                }}
              >
                Description
              </Text>
            </View>

            <Text
              style={{
                color: "#6B7280",
                fontSize: 14,
                lineHeight: 23,
              }}
            >
              {task.description || "No description provided."}
            </Text>
          </View>

          {/* Assignment Details */}
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 18,
              padding: 17,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: "#F1F0F8",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.05,
              shadowRadius: 5,
              elevation: 2,
            }}
          >
            <Text
              style={{
                fontSize: 17,
                fontWeight: "800",
                color: "#111827",
                marginBottom: 17,
              }}
            >
              Assignment Details
            </Text>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 12,
                backgroundColor: "#F8F7FC",
                padding: 12,
                borderRadius: 12,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: "#F4F0FF",
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 10,
                }}
              >
                <User size={17} color="#6B46FF" />
              </View>

              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: "#9CA3AF",
                    fontSize: 11,
                    marginBottom: 3,
                  }}
                >
                  Assigned To
                </Text>

                <Text
                  style={{
                    color: "#374151",
                    fontSize: 14,
                    fontWeight: "700",
                  }}
                >
                  {task.assignedTo?.name ||
                    task.createdBy?.name ||
                    "Unknown"}
                </Text>
              </View>
            </View>
          </View>

          {/* Comments */}
          <View
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: 18,
              padding: 17,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: "#F1F0F8",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.05,
              shadowRadius: 5,
              elevation: 2,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 15,
              }}
            >
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: "800",
                  color: "#111827",
                }}
              >
                Comments ({comments.length})
              </Text>

              <View
                style={{
                  backgroundColor: "#F4F0FF",
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 20,
                }}
              >
                <Text
                  style={{
                    color: "#6B46FF",
                    fontSize: 11,
                    fontWeight: "700",
                  }}
                >
                  Discussion
                </Text>
              </View>
            </View>

            {loadingComments ? (
              <ActivityIndicator
                size="small"
                color="#7B61FF"
                style={{ marginVertical: 15 }}
              />
            ) : comments.length > 0 ? (
              <View>
                {comments.map((item) => (
                  <View
                    key={item._id}
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-start",
                      marginBottom: 12,
                      paddingVertical: 10,
                      paddingHorizontal: 11,
                      backgroundColor: "#F8F7FC",
                      borderRadius: 12,
                    }}
                  >
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        backgroundColor: "#F4F0FF",
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 10,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: "800",
                          color: "#6B46FF",
                        }}
                      >
                        {item.author?.name
                          ? item.author.name.charAt(0).toUpperCase()
                          : "?"}
                      </Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          marginBottom: 5,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: "800",
                            color: "#374151",
                          }}
                        >
                          {item.author?.name || "Unknown"}
                        </Text>

                        <Text
                          style={{
                            fontSize: 10,
                            color: "#9CA3AF",
                          }}
                        >
                          {new Date(
                            item.createdAt
                          ).toLocaleDateString()}
                        </Text>
                      </View>

                      <Text
                        style={{
                          fontSize: 13,
                          color: "#4B5563",
                          lineHeight: 20,
                        }}
                      >
                        {item.content}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View
                style={{
                  alignItems: "center",
                  paddingVertical: 20,
                }}
              >
                <View
                  style={{
                    width: 55,
                    height: 55,
                    borderRadius: 28,
                    backgroundColor: "#F4F0FF",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 10,
                  }}
                >
                  <Send size={23} color="#7B61FF" />
                </View>

                <Text
                  style={{
                    color: "#6B7280",
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  No comments yet
                </Text>

                <Text
                  style={{
                    color: "#9CA3AF",
                    fontSize: 11,
                    marginTop: 4,
                  }}
                >
                  Start the conversation
                </Text>
              </View>
            )}

            {/* Add Comment */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 9,
                backgroundColor: "#F8F7FC",
                borderRadius: 13,
                padding: 9,
                borderWidth: 1,
                borderColor: "#EEEAFB",
                marginTop: 10,
              }}
            >
              <View
                style={{
                  width: 35,
                  height: 35,
                  borderRadius: 10,
                  backgroundColor: "#F4F0FF",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <User size={17} color="#6B46FF" />
              </View>

              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="Write a comment..."
                placeholderTextColor="#9CA3AF"
                style={{
                  flex: 1,
                  minHeight: 38,
                  maxHeight: 100,
                  paddingVertical: 8,
                  paddingHorizontal: 8,
                  fontSize: 13,
                  color: "#111827",
                }}
                multiline
              />

              <TouchableOpacity
                activeOpacity={0.8}
                style={{
                  width: 39,
                  height: 39,
                  borderRadius: 11,
                  backgroundColor:
                    submittingComment || !comment.trim()
                      ? "#C4B5FD"
                      : "#6B46FF",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onPress={submitComment}
                disabled={submittingComment || !comment.trim()}
              >
                {submittingComment ? (
                  <ActivityIndicator
                    size="small"
                    color="#FFFFFF"
                  />
                ) : (
                  <Send size={17} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

export default EmployeeTaskDetailScreen;