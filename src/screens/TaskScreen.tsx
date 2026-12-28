
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { RootStackParamList } from "../navigation/AppNavigator";

import {
  Clipboard,
  CheckSquare,
  Clock,
  PlusCircle,
  Smile,
  Frown,
  Meh,
  CalendarDays,
  ChevronRight,
} from "lucide-react-native";

import AddTask from "../components/AddTask";

interface Task {
  _id: string;
  title: string;
  status: string;
  priority: string;
  createdAt: string;
  createdBy?: {
    name?: string;
  };
  progress?: number;
}

const SmallStat = ({ icon, label, value, color }: any) => (
  <View className="flex-1 items-center justify-center py-3">
    <View
      className="mb-2 items-center justify-center rounded-xl p-3"
      style={{ backgroundColor: color }}
    >
      {icon}
    </View>

    <Text className="text-xl font-extrabold text-gray-900">
      {value}
    </Text>

    <Text className="mt-1 text-center text-xs font-medium text-gray-500">
      {label}
    </Text>
  </View>
);

const TaskCard = ({ item, onPress, onUpdateStatus }: any) => {
  const formatDate = (dateString: string) => {
    if (!dateString) return "Date unavailable";

    const date = new Date(dateString);

    if (isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getProgress = () => {
    switch (item.status) {
      case "To Do":
        return 0;
      case "In Progress":
        return 50;
      case "Done":
        return 100;
      default:
        return 0;
    }
  };

  const getStatusStyle = () => {
    switch (item.status) {
      case "To Do":
        return {
          backgroundColor: "#F4F0FF",
          color: "#7B61FF",
        };

      case "In Progress":
        return {
          backgroundColor: "#EEF7FF",
          color: "#2196F3",
        };

      case "Done":
        return {
          backgroundColor: "#E9FFF0",
          color: "#34C759",
        };

      default:
        return {
          backgroundColor: "#F1F5F9",
          color: "#64748B",
        };
    }
  };

  const getPriorityStyle = () => {
    switch (item.priority?.toLowerCase()) {
      case "high":
        return {
          backgroundColor: "#FFEAEA",
          color: "#D32F2F",
        };

      case "medium":
        return {
          backgroundColor: "#FFF6E5",
          color: "#F9A825",
        };

      case "low":
        return {
          backgroundColor: "#E9FFF0",
          color: "#2E7D32",
        };

      default:
        return {
          backgroundColor: "#F1F5F9",
          color: "#64748B",
        };
    }
  };

  const statusStyle = getStatusStyle();
  const priorityStyle = getPriorityStyle();

  return (
    
    <View className="mb-4 overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">

      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
      >
        <View className="flex-row items-start">

          <View className="mr-3 h-12 w-12 items-center justify-center rounded-xl bg-[#F4F0FF]">
            <Clipboard size={21} color="#6B46FF" />
          </View>

          <View className="flex-1">
            <Text
              className="text-base font-bold leading-6 text-gray-900"
              numberOfLines={2}
            >
              {item.title}
            </Text>

            <View className="mt-2 flex-row flex-wrap items-center">

              <View
                className="mb-1 mr-2 flex-row items-center rounded-full px-3 py-1.5"
                style={{ backgroundColor: statusStyle.backgroundColor }}
              >
                <Clock size={12} color={statusStyle.color} />

                <Text
                  className="ml-1.5 text-xs font-bold"
                  style={{ color: statusStyle.color }}
                >
                  {item.status}
                </Text>
              </View>

              <View
                className="mb-1 rounded-full px-3 py-1.5"
                style={{ backgroundColor: priorityStyle.backgroundColor }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: priorityStyle.color }}
                >
                  {item.priority || "Normal"} Priority
                </Text>
              </View>

            </View>
          </View>

          <ChevronRight size={19} color="#9CA3AF" />

        </View>

        <View className="mt-4 flex-row flex-wrap items-center border-t border-gray-100 pt-3">

          <View className="mr-4 flex-row items-center">
            <CalendarDays size={14} color="#9CA3AF" />

            <Text className="ml-1.5 text-xs text-gray-500">
              {formatDate(item.createdAt)}
            </Text>
          </View>

          <Text
            className="flex-1 text-xs text-gray-500"
            numberOfLines={1}
          >
            By: {item.createdBy?.name || "Unknown"}
          </Text>

        </View>

        <View className="mt-4">

          <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-xs font-semibold text-gray-500">
              Task Progress
            </Text>

            <Text className="text-xs font-bold text-[#6B46FF]">
              {getProgress()}%
            </Text>
          </View>

          <View className="h-2 overflow-hidden rounded-full bg-gray-100">
            <View
              className="h-full rounded-full bg-[#6B46FF]"
              style={{ width: `${getProgress()}%` }}
            />
          </View>

        </View>
      </TouchableOpacity>

      {item.status !== "Done" && (
        <View className="mt-4 flex-row justify-end border-t border-gray-100 pt-3">

          {item.status === "To Do" && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onUpdateStatus(item._id, "In Progress")}
              className="min-w-[115px] flex-row items-center justify-center rounded-xl bg-[#2196F3] px-5 py-3"
            >
              <Text className="text-sm font-bold text-white">
                Start Task
              </Text>

              <ChevronRight size={16} color="white" />
            </TouchableOpacity>
          )}

          {item.status === "In Progress" && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onUpdateStatus(item._id, "Done")}
              className="min-w-[115px] flex-row items-center justify-center rounded-xl bg-[#34C759] px-5 py-3"
            >
              <CheckSquare size={16} color="white" />

              <Text className="ml-2 text-sm font-bold text-white">
                Complete
              </Text>
            </TouchableOpacity>
          )}

        </View>
      )}

      {item.status === "Done" && (
        <View className="mt-4 flex-row items-center justify-center rounded-xl bg-[#E9FFF0] py-3">
          <CheckSquare size={16} color="#34C759" />

          <Text className="ml-2 text-sm font-bold text-[#34C759]">
            Task Completed
          </Text>
        </View>
      )}

    </View>
  );
};

export default function TaskScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [tab, setTab] = useState("To Do");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [counts, setCounts] = useState({
    todo: 0,
    inprogress: 0,
    done: 0,
  });

  const [showModal, setShowModal] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Error", "Please login again.");
        return;
      }

      const response = await fetch(
        "https://employ-trac.onrender.com/tasks/my",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        const taskList = Array.isArray(data) ? data : [];

        setTasks(taskList);

        setCounts({
          todo: taskList.filter((t: Task) => t.status === "To Do").length,
          inprogress: taskList.filter(
            (t: Task) => t.status === "In Progress"
          ).length,
          done: taskList.filter((t: Task) => t.status === "Done").length,
        });
      } else {
        Alert.alert("Error", data.error || "Failed to fetch tasks");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to fetch tasks");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTasks();
  };

  const updateTaskStatus = async (
    taskId: string,
    newStatus: string
  ) => {
    try {
      const token = await AsyncStorage.getItem("token");

      const response = await fetch(
        `https://employ-trac.onrender.com/tasks/${taskId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (response.ok) {
        await fetchTasks();

        if (newStatus === "In Progress") {
          setTab("In Progress");
        } else if (newStatus === "Done") {
          setTab("Done");
        }
      } else {
        Alert.alert("Error", "Failed to update task status");
      }
    } catch (error) {
      Alert.alert("Error", "Failed to update task status");
    }
  };

  const filteredTasks = tasks.filter(
    (task) => task.status === tab
  );

  const total = counts.todo + counts.inprogress + counts.done;

  const completionPercentage =
    total === 0 ? 0 : Math.round((counts.done / total) * 100);

  const getTaskStatus = () => {
    if (total === 0 || counts.done === total) {
      return {
        text: "Good",
        icon: <Smile size={15} color="#1B873F" />,
      };
    }

    if (counts.done >= total / 2) {
      return {
        text: "Okay",
        icon: <Meh size={15} color="#FFA500" />,
      };
    }

    return {
      text: "Poor",
      icon: <Frown size={15} color="#FF0000" />,
    };
  };

  const renderHeader = () => (
    <View>

      <LinearGradient
        colors={["#7B61FF", "#5B3BFF"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          paddingTop: 25,
          paddingBottom: 24,
          paddingHorizontal: 18,
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
        }}
      >

        <View className="mb-5 flex-row items-center justify-between">

          <View className="flex-1">
            <Text className="text-2xl font-extrabold text-white">
              Challenges Awaiting
            </Text>

            <Text className="mt-1 text-sm text-white/80">
              Let's tackle your to do list
            </Text>
          </View>

          {/* Create Task button replaces Users icon */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setShowModal(true)}
            className="ml-3 flex-row items-center rounded-xl bg-white px-3 py-3"
          >
            <PlusCircle size={19} color="#6B46FF" />

            <Text className="ml-1.5 text-xs font-extrabold text-[#6B46FF]">
              Create Task
            </Text>
          </TouchableOpacity>

        </View>

        <View className="rounded-2xl bg-white p-3 shadow-md">

          <View className="flex-row items-center justify-between">

            <SmallStat
              icon={<CheckSquare size={19} color="white" />}
              label="To Do"
              value={counts.todo}
              color="#6B46FF"
            />

            <View className="h-14 w-px bg-gray-100" />

            <SmallStat
              icon={<Clock size={19} color="white" />}
              label="In Progress"
              value={counts.inprogress}
              color="#2196F3"
            />

            <View className="h-14 w-px bg-gray-100" />

            <SmallStat
              icon={<Clipboard size={19} color="white" />}
              label="Done"
              value={counts.done}
              color="#34C759"
            />

          </View>

        </View>

      </LinearGradient>

      <View className="px-4 pt-5">

        <View className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">

          <View className="flex-row items-center justify-between">

            <View className="flex-1">
              <Text className="text-base font-bold text-gray-900">
                Sprint Burnout Stats
              </Text>

              <Text className="mt-1 text-xs text-gray-500">
                Your task completion overview
              </Text>
            </View>

            <View className="flex-row items-center rounded-full bg-[#E9FFF0] px-3 py-2">
              {getTaskStatus().icon}

              <Text className="ml-1.5 text-xs font-bold text-[#1B873F]">
                {getTaskStatus().text}
              </Text>
            </View>

          </View>

          <View className="mt-4 flex-row items-center">

            <Text className="mr-3 text-2xl">
              {total === 0 || counts.done === total
                ? "😊"
                : counts.done >= total / 2
                ? "😐"
                : "😢"}
            </Text>

            <View className="flex-1">

              <View className="mb-2 flex-row items-center justify-between">
                <Text className="text-xs font-medium text-gray-500">
                  Overall Progress
                </Text>

                <Text className="text-xs font-bold text-[#6B46FF]">
                  {completionPercentage}%
                </Text>
              </View>

              <View className="h-2 overflow-hidden rounded-full bg-gray-100">
                <View
                  className="h-full rounded-full bg-[#6B46FF]"
                  style={{ width: `${completionPercentage}%` }}
                />
              </View>

            </View>

          </View>

          <Text className="mt-3 text-xs leading-5 text-gray-500">
            {counts.done} out of {total} tasks completed.
            Keep moving forward!
          </Text>

        </View>

      </View>

      <View className="px-4 pt-5">

        <View className="flex-row rounded-2xl bg-gray-100 p-1.5">

          {[
            { name: "To Do", count: counts.todo },
            { name: "In Progress", count: counts.inprogress },
            { name: "Done", count: counts.done },
          ].map((item) => {
            const active = tab === item.name;

            return (
              <TouchableOpacity
                key={item.name}
                activeOpacity={0.8}
                onPress={() => setTab(item.name)}
                className={`flex-1 flex-row items-center justify-center rounded-xl px-1 py-3 ${
                  active ? "bg-[#6B46FF]" : "bg-transparent"
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={`text-xs font-bold ${
                    active ? "text-white" : "text-gray-600"
                  }`}
                >
                  {item.name}
                </Text>

                <View
                  className={`ml-1.5 min-w-[21px] items-center rounded-full px-1.5 py-1 ${
                    active ? "bg-white/20" : "bg-gray-200"
                  }`}
                >
                  <Text
                    className={`text-[10px] font-bold ${
                      active ? "text-white" : "text-gray-600"
                    }`}
                  >
                    {item.count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}

        </View>

      </View>

      <View className="flex-row items-center justify-between px-5 pb-3 pt-5">

        <View>
          <Text className="text-lg font-extrabold text-gray-900">
            {tab} Tasks
          </Text>

          <Text className="mt-1 text-xs text-gray-500">
            {filteredTasks.length} tasks available
          </Text>
        </View>

        <View className="rounded-xl bg-[#F4F0FF] px-3 py-2">
          <Text className="text-xs font-bold text-[#6B46FF]">
            {filteredTasks.length} Total
          </Text>
        </View>

      </View>

    </View>
  );

return (
  <SafeAreaView
    edges={["top"]}
    className="flex-1 bg-[#7B61FF]"
  >
    <StatusBar
      backgroundColor="#7B61FF"
      barStyle="light-content"
    />

    <View className="flex-1 bg-[#F6F7FB]">
      {/* Scrollable task content */}
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingBottom: 30,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#7B61FF"]}
            tintColor="#7B61FF"
          />
        }
      >
        {renderHeader()}

        <View className="px-4">
          {loading ? (
            <View className="items-center justify-center py-16">
              <ActivityIndicator size="large" color="#7B61FF" />
              <Text className="mt-3 text-sm font-medium text-gray-500">
                Loading your tasks...
              </Text>
            </View>
          ) : filteredTasks.length > 0 ? (
            filteredTasks.map((item) => (
              <TaskCard
                key={item._id}
                item={item}
                onPress={() =>
                  navigation.navigate("TaskDetail", {
                    taskId: item._id,
                  })
                }
                onUpdateStatus={updateTaskStatus}
              />
            ))
          ) : (
            <View className="items-center justify-center rounded-2xl border border-gray-100 bg-white px-5 py-12">
              <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-[#F4F0FF]">
                <Clipboard size={35} color="#7B61FF" />
              </View>

              <Text className="text-base font-bold text-gray-900">
                No {tab} Tasks
              </Text>

              <Text className="mt-2 text-center text-sm leading-5 text-gray-500">
                There are no tasks in this section right now.
              </Text>

              {tab === "To Do" && (
                <TouchableOpacity
                  onPress={() => setShowModal(true)}
                  className="mt-5 rounded-xl bg-[#6B46FF] px-5 py-3"
                >
                  <Text className="text-sm font-bold text-white">
                    Create New Task
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add Task Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <AddTask
          onClose={() => setShowModal(false)}
          onSubmit={() => {
            setShowModal(false);
            fetchTasks();
          }}
        />
      </Modal>
    </View>
  </SafeAreaView>
);
}
