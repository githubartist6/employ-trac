import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Linking,
  Alert,
  StatusBar,
} from "react-native";
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MessageCircle,
  Phone,
  Mail,
  Book,
  Clock,
  Users,
  BarChart3,
  ShieldCheck,
  CalendarCheck,
  FileText,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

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
};

const HelpSupportScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [showFAQSection, setShowFAQSection] = useState(false);
  const [showGuideSection, setShowGuideSection] = useState(false);
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(0);

  const handleContactSupport = async () => {
    Haptics.selectionAsync();
    try {
      await Linking.openURL("mailto:support@hrmasterpro.com");
    } catch {
      Alert.alert("Unable to Open", "Please email us at support@hrmasterpro.com");
    }
  };

  const handleCallSupport = async () => {
    Haptics.selectionAsync();
    try {
      await Linking.openURL("tel:+15559876543");
    } catch {
      Alert.alert("Unable to Open", "Please dial +1 (555) 987-6543");
    }
  };

  const handleCommunityPress = () => {
    Haptics.selectionAsync();
    Alert.alert(
      "Community Forum",
      "Coming soon! We're building a space for HRMaster Pro users to connect and share tips."
    );
  };

  const faqs = [
    {
      question: "How do I add a new employee?",
      answer:
        "Go to Employee Management > Add Employee, fill in the required profile details, and tap Save.",
    },
    {
      question: "How to generate reports?",
      answer:
        "Navigate to Reports & Analytics, choose your date range and category (Attendance, Leave, Expenses, or Tasks), then tap PDF, Excel, or CSV to export.",
    },
    {
      question: "How to reset my password?",
      answer:
        "Go to Settings > Security Settings > Change Password and follow the verification steps.",
    },
    {
      question: "How to track live employee locations?",
      answer:
        "Open Reports & Analytics > Live Map, then use the date strip or calendar icon to inspect locations by date.",
    },
  ];

  const userGuideSteps = [
    {
      icon: Users,
      title: "1. Setup & Manage Employees",
      description:
        "Add employee profiles, assign roles (Admin/Employee), and keep contact details updated.",
    },
    {
      icon: CalendarCheck,
      title: "2. Attendance & Leave",
      description:
        "Employees check in/out with location tracking. Review and approve/reject leave requests from the Leave section.",
    },
    {
      icon: BarChart3,
      title: "3. Analytics & Exports",
      description:
        "Monitor attendance trends, leave utilization, expenses, and tasks, then download PDF, Excel, or CSV reports.",
    },
    {
      icon: ShieldCheck,
      title: "4. Security & Account",
      description:
        "Update your password regularly and keep app permissions enabled for smooth tracking and notifications.",
    },
  ];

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
        <View className="flex-row items-center">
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
              Help & Support
            </Text>
            <Text
              className="text-xs mt-0.5"
              style={{ color: "rgba(255,255,255,0.85)" }}
            >
              FAQs, quick guide & contact options
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        style={{ backgroundColor: COLORS.background }}
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Contact Support */}
        <View
          className="bg-white rounded-2xl p-5 mb-5"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <Text
            className="text-base font-bold mb-1"
            style={{ color: COLORS.text }}
          >
            Contact Support
          </Text>
          <Text className="text-xs mb-3" style={{ color: COLORS.muted }}>
            Reach out to our team for quick assistance
          </Text>

          <TouchableOpacity
            onPress={handleCallSupport}
            activeOpacity={0.75}
            className="flex-row items-center py-3.5 border-b"
            style={{ borderColor: COLORS.border }}
          >
            <View
              className="w-10 h-10 rounded-xl items-center justify-center"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Phone size={19} color={COLORS.purple} />
            </View>
            <View className="flex-1 ml-3">
              <Text
                className="text-sm font-semibold"
                style={{ color: COLORS.text }}
              >
                Call Support
              </Text>
              <Text className="text-xs mt-0.5" style={{ color: COLORS.muted }}>
                +1 (555) 987-6543
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleContactSupport}
            activeOpacity={0.75}
            className="flex-row items-center pt-3.5"
          >
            <View
              className="w-10 h-10 rounded-xl items-center justify-center"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Mail size={19} color={COLORS.purple} />
            </View>
            <View className="flex-1 ml-3">
              <Text
                className="text-sm font-semibold"
                style={{ color: COLORS.text }}
              >
                Email Support
              </Text>
              <Text className="text-xs mt-0.5" style={{ color: COLORS.muted }}>
                support@hrmasterpro.com
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Resources (Inline Expandable Sections) */}
        <View
          className="bg-white rounded-2xl p-5 mb-5"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <Text
            className="text-base font-bold mb-1"
            style={{ color: COLORS.text }}
          >
            Resources
          </Text>
          <Text className="text-xs mb-3" style={{ color: COLORS.muted }}>
            Tap to open FAQs or the user guide right here
          </Text>

          {/* 1. Frequently Asked Questions Toggle */}
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setShowFAQSection((prev) => !prev);
            }}
            activeOpacity={0.75}
            className="flex-row items-center justify-between py-3.5 border-b"
            style={{ borderColor: COLORS.border }}
          >
            <View className="flex-row items-center flex-1">
              <View
                className="w-10 h-10 rounded-xl items-center justify-center"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <HelpCircle size={19} color={COLORS.purple} />
              </View>
              <Text
                className="text-sm font-semibold ml-3"
                style={{ color: COLORS.text }}
              >
                Frequently Asked Questions
              </Text>
            </View>
            {showFAQSection ? (
              <ChevronUp size={19} color={COLORS.purple} />
            ) : (
              <ChevronDown size={19} color={COLORS.muted} />
            )}
          </TouchableOpacity>

          {/* Inline FAQ Mini Section */}
          {showFAQSection && (
            <View
              className="rounded-xl p-3.5 my-3"
              style={{ backgroundColor: "#F7F8FC" }}
            >
              {faqs.map((faq, index) => {
                const isOpen = expandedFaqIndex === index;
                return (
                  <TouchableOpacity
                    key={faq.question}
                    activeOpacity={0.75}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setExpandedFaqIndex(isOpen ? null : index);
                    }}
                    className={
                      index !== faqs.length - 1
                        ? "pb-3 mb-3 border-b"
                        : ""
                    }
                    style={
                      index !== faqs.length - 1
                        ? { borderColor: COLORS.border }
                        : undefined
                    }
                  >
                    <View className="flex-row items-center justify-between">
                      <Text
                        className="text-sm font-semibold flex-1 pr-2"
                        style={{ color: COLORS.navy }}
                      >
                        {faq.question}
                      </Text>
                      {isOpen ? (
                        <ChevronUp size={16} color={COLORS.purple} />
                      ) : (
                        <ChevronDown size={16} color={COLORS.muted} />
                      )}
                    </View>
                    {isOpen && (
                      <Text
                        className="text-xs mt-2 leading-5"
                        style={{ color: COLORS.muted }}
                      >
                        {faq.answer}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* 2. User Guide Toggle */}
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setShowGuideSection((prev) => !prev);
            }}
            activeOpacity={0.75}
            className="flex-row items-center justify-between py-3.5 border-b"
            style={{ borderColor: COLORS.border }}
          >
            <View className="flex-row items-center flex-1">
              <View
                className="w-10 h-10 rounded-xl items-center justify-center"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <Book size={19} color={COLORS.purple} />
              </View>
              <Text
                className="text-sm font-semibold ml-3"
                style={{ color: COLORS.text }}
              >
                User Guide
              </Text>
            </View>
            {showGuideSection ? (
              <ChevronUp size={19} color={COLORS.purple} />
            ) : (
              <ChevronDown size={19} color={COLORS.muted} />
            )}
          </TouchableOpacity>

          {/* Inline User Guide Mini Section */}
          {showGuideSection && (
            <View
              className="rounded-xl p-3.5 my-3"
              style={{ backgroundColor: "#F7F8FC" }}
            >
              {userGuideSteps.map((step, index) => {
                const Icon = step.icon;
                return (
                  <View
                    key={step.title}
                    className={`flex-row items-start ${
                      index !== userGuideSteps.length - 1
                        ? "pb-3 mb-3 border-b"
                        : ""
                    }`}
                    style={
                      index !== userGuideSteps.length - 1
                        ? { borderColor: COLORS.border }
                        : undefined
                    }
                  >
                    <View
                      className="w-8 h-8 rounded-lg items-center justify-center mt-0.5"
                      style={{ backgroundColor: COLORS.lavender }}
                    >
                      <Icon size={16} color={COLORS.purple} />
                    </View>
                    <View className="flex-1 ml-3">
                      <Text
                        className="text-xs font-bold"
                        style={{ color: COLORS.navy }}
                      >
                        {step.title}
                      </Text>
                      <Text
                        className="text-xs mt-1 leading-4"
                        style={{ color: COLORS.muted }}
                      >
                        {step.description}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* 3. Community Forum (Coming Soon) */}
          <TouchableOpacity
            onPress={handleCommunityPress}
            activeOpacity={0.75}
            className="flex-row items-center justify-between pt-3.5"
          >
            <View className="flex-row items-center flex-1">
              <View
                className="w-10 h-10 rounded-xl items-center justify-center"
                style={{ backgroundColor: "#F5F2FF" }}
              >
                <MessageCircle size={19} color={COLORS.violet} />
              </View>
              <Text
                className="text-sm font-semibold ml-3"
                style={{ color: COLORS.text }}
              >
                Community Forum
              </Text>
            </View>
            <View
              className="px-2.5 py-1 rounded-full"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Text
                className="text-[11px] font-bold"
                style={{ color: COLORS.purple }}
              >
                Coming Soon
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Support Hours */}
        <View
          className="bg-white rounded-2xl p-5"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <View className="flex-row items-center mb-3.5">
            <View
              className="w-10 h-10 rounded-xl items-center justify-center"
              style={{ backgroundColor: COLORS.lavender }}
            >
              <Clock size={19} color={COLORS.purple} />
            </View>
            <Text
              className="text-base font-bold ml-3"
              style={{ color: COLORS.text }}
            >
              Support Hours
            </Text>
          </View>

          <View
            className="flex-row justify-between py-2.5 border-b"
            style={{ borderColor: COLORS.border }}
          >
            <Text className="text-sm" style={{ color: COLORS.muted }}>
              Monday - Friday
            </Text>
            <Text
              className="text-sm font-semibold"
              style={{ color: COLORS.navy }}
            >
              9:00 AM - 6:00 PM
            </Text>
          </View>

          <View
            className="flex-row justify-between py-2.5 border-b"
            style={{ borderColor: COLORS.border }}
          >
            <Text className="text-sm" style={{ color: COLORS.muted }}>
              Saturday
            </Text>
            <Text
              className="text-sm font-semibold"
              style={{ color: COLORS.navy }}
            >
              10:00 AM - 4:00 PM
            </Text>
          </View>

          <View className="flex-row justify-between py-2.5">
            <Text className="text-sm" style={{ color: COLORS.muted }}>
              Sunday
            </Text>
            <Text className="text-sm font-semibold" style={{ color: "#DC5454" }}>
              Closed
            </Text>
          </View>

          <View
            className="flex-row items-center mt-3 p-3 rounded-xl"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <FileText size={15} color={COLORS.navy} />
            <Text
              className="text-xs ml-2 flex-1"
              style={{ color: COLORS.navy }}
            >
              Response time: Within 24 hours for email support
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default HelpSupportScreen;