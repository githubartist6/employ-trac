import { View, Text, TouchableOpacity, TextInput, Alert } from "react-native";
import React, { useState } from "react";
import {
  CheckCircle,
  Clock,
  FileText,
  Plus,
  Save,
  TrendingUp,
} from "lucide-react-native";

const ReportForm = () => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [workHours, setWorkHours] = useState("");
  const [tasksCompleted, setTasksCompleted] = useState("");
  const [challenges, setChallenges] = useState("");
  const [nextSteps, setNextSteps] = useState("");
  const [date, setDate] = useState(new Date().toLocaleDateString());

  const handleSubmitReport = () => {
    if (!workHours || !tasksCompleted) {
      Alert.alert("Error", "Please fill in required fields");
      return;
    }

    // In a real app, this would send data to a backend
    console.log({
      date,
      workHours,
      tasksCompleted,
      challenges,
      nextSteps,
    });

    setIsSubmitted(true);
    setTimeout(() => {
      setIsSubmitted(false);
      resetForm();
    }, 2000);
  };

  const resetForm = () => {
    setWorkHours("");
    setTasksCompleted("");
    setChallenges("");
    setNextSteps("");
  };
  return (
    <View className="px-4 mt-6">
      {isSubmitted ? (
        <View className="bg-white rounded-2xl p-6 items-center mb-6 shadow-sm">
          <CheckCircle size={48} color="#4CAF50" />
          <Text className="text-xl font-bold text-[#212121] mt-4">
            Report Submitted!
          </Text>
          <Text className="text-[#757575] text-center mt-2">
            Your daily report has been successfully submitted
          </Text>
        </View>
      ) : null}

      <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
        <View className="flex-row items-center mb-4">
          <Clock size={24} color="#2196F3" />
          <Text className="text-[#212121] font-bold ml-2 text-lg">
            Work Hours
          </Text>
        </View>

        <View className="flex-row gap-3">
          <TouchableOpacity
            className={`flex-1 py-3 rounded-lg items-center ${
              workHours === "4" ? "bg-[#2196F3]" : "bg-gray-100"
            }`}
            onPress={() => setWorkHours("4")}
          >
            <Text
              className={
                workHours === "4" ? "text-white font-bold" : "text-[#212121]"
              }
            >
              4 hrs
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 py-3 rounded-lg items-center ${
              workHours === "6" ? "bg-[#2196F3]" : "bg-gray-100"
            }`}
            onPress={() => setWorkHours("6")}
          >
            <Text
              className={
                workHours === "6" ? "text-white font-bold" : "text-[#212121]"
              }
            >
              6 hrs
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 py-3 rounded-lg items-center ${
              workHours === "8" ? "bg-[#2196F3]" : "bg-gray-100"
            }`}
            onPress={() => setWorkHours("8")}
          >
            <Text
              className={
                workHours === "8" ? "text-white font-bold" : "text-[#212121]"
              }
            >
              8 hrs
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          className="border border-gray-300 rounded-lg p-3 mt-4"
          placeholder="Or enter custom hours"
          value={workHours}
          onChangeText={setWorkHours}
          keyboardType="numeric"
        />
      </View>

      <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
        <View className="flex-row items-center mb-4">
          <FileText size={24} color="#2196F3" />
          <Text className="text-[#212121] font-bold ml-2 text-lg">
            Tasks Completed *
          </Text>
        </View>

        <TextInput
          className="border border-gray-300 rounded-lg p-3 h-32"
          placeholder="Describe the tasks you completed today..."
          multiline
          textAlignVertical="top"
          value={tasksCompleted}
          onChangeText={setTasksCompleted}
        />
      </View>

      <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
        <View className="flex-row items-center mb-4">
          <TrendingUp size={24} color="#2196F3" />
          <Text className="text-[#212121] font-bold ml-2 text-lg">
            Challenges Faced
          </Text>
        </View>

        <TextInput
          className="border border-gray-300 rounded-lg p-3 h-24"
          placeholder="Any obstacles or difficulties encountered..."
          multiline
          textAlignVertical="top"
          value={challenges}
          onChangeText={setChallenges}
        />
      </View>

      <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
        <View className="flex-row items-center mb-4">
          <Plus size={24} color="#2196F3" />
          <Text className="text-[#212121] font-bold ml-2 text-lg">
            Next Steps
          </Text>
        </View>

        <TextInput
          className="border border-gray-300 rounded-lg p-3 h-24"
          placeholder="What are your plans for tomorrow?"
          multiline
          textAlignVertical="top"
          value={nextSteps}
          onChangeText={setNextSteps}
        />
      </View>

      <TouchableOpacity
        className="bg-[#2196F3] rounded-2xl py-4 mb-6 flex-row items-center justify-center"
        onPress={handleSubmitReport}
      >
        <Save size={24} color="white" />
        <Text className="text-white font-bold text-lg ml-2">Submit Report</Text>
      </TouchableOpacity>
    </View>
  );
};

export default ReportForm;
