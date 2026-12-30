import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import SplashScreen from "../screens/SplashScreen";
import GetStartedScreen from "../screens/GetStartedScreen";
import AdminLoginScreen from "../screens/AdminLoginScreen";
import AdminBottomTabNavigator from "./AdminBottomTabNavigator";
import EmployeeLoginScreen from "../screens/EmployeeLoginScreen";
import BottomTabNavigator from "./BottomTabNavigator";
import EmployeeDetailsScreen from "../screens/EmployeeDetailsScreen";
import CompanySettingsScreen from "../screens/CompanySettingsScreen";
import UserManagementScreen from "../screens/UserManagementScreen";
import SecuritySettingsScreen from "../screens/SecuritySettingScreen";
import HelpSupportScreen from "../screens/HelpSupportScreen";
import AboutHRMasterProScreen from "../screens/AboutHRMasterProScreen";
import AdminForgotPasswordScreen from "../screens/AdminForgotPasswordScreen";
import ReimburseDetailScreen from "../screens/ReimburseDetailsScreen";
import LeaveDetailScreen from "../screens/LeaveDetailScreen";
import AdminLeaveScreen from "../screens/AdminLeaveScreen";
import AdminReimburseScreen from "../screens/AdminReimburseScreen";
import HolidayCalendarScreen from "../screens/HolidayCalendarScreen";
import NotificationScreen from "../screens/NotificationScreen";
import AdminAttendanceScreen from "../screens/AdminAttendanceScreen";
import AttendanceDetailScreen from "../screens/AttendanceDetailScreen";
import AdminNotificationScreen from "../screens/AdminNotificationScreen";
import EmployeeLeaveScreen from "../screens/EmployeeLeaveScreen";
import EmployeeReimburseScreen from "../screens/EmployeeReimburseScreen";
import EmployeeAttendanceScreen from "../screens/EmployeeAttendanceScreen";
import EmployeeDailyReportScreen from "../screens/EmployeeDailyReportScreen";
import TaskDetailsScreen from "../screens/TaskDetailsScreen";
import EmployeeTaskScreen from "../screens/EmployeeTaskScreen";
import EmployeeTaskDetailScreen from "../screens/EmployeeTaskDetailScreen";
import PrivacyControlsScreen from "../screens/PrivacyControlsScreen";
import EmployeeLocationHistoryScreen from "../screens/EmployeeLocationHistoryScreen";
import EmployeeAttendanceHistoryScreen from "../screens/EmployeeAttendanceHistoryScreen";

export type RootStackParamList = {
  Splash: undefined;
  GetStarted: undefined;
  AdminLogin: undefined;
  AdminBottomTab: undefined;
  EmployeeLogin: undefined;
  BottomTab: undefined;
  EmployeeDetails: { employeeId: string };
  CompanySettings: undefined;
  UserManagement: undefined;
  SecuritySettings: undefined;
  HelpSupport: undefined;
  AdminDashboard: undefined;
  AboutHRMasterPro: undefined;
  EmployeeDashboard: undefined;
  AdminForgotPassword: undefined;
  AdminPasswordOtpVerification: undefined;
  AdminPasswordChange: undefined;
  ReimburseDetail: { reimburseId: string };
  LeaveDetail: { leaveId: string };
  HolidayCalendarScreen: undefined;
  NotificationScreen: undefined;
  AdminLeave: undefined;
  AdminReimburse: undefined;
  AdminAttendance: undefined;
  AttendanceDetail: { attendanceId: string };
  AdminNotificationScreen: undefined;
  MessageScreen: undefined;
  AdminMessageScreen: undefined;
  EmployeeLeaveScreen: { employeeId: string };
  EmployeeReimburseScreen: undefined;
  EmployeeAttendanceScreen: { employeeId: string };
  EmployeeDailyReportScreen: undefined;
  TaskDetail: { taskId: string };
  EmployeeTaskScreen: { employeeId: string };
  EmployeeTaskDetailScreen: { taskId: string };
  PrivacyControls: undefined;
  EmployeeLocationHistoryScreen: {employeeId?: string; employeeName?: string; focusDate?: string; attendanceRecords?: any[];};
  EmployeeAttendanceHistory: {employeeId: string; employeeName?: string;};
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="GetStarted" component={GetStartedScreen} />
        <Stack.Screen name="AdminLogin" component={AdminLoginScreen} />
        <Stack.Screen
          name="AdminDashboard"
          component={AdminBottomTabNavigator}
        />
        <Stack.Screen name="EmployeeDashboard" component={BottomTabNavigator} />
        <Stack.Screen name="EmployeeLogin" component={EmployeeLoginScreen} />
        <Stack.Screen
          name="EmployeeDetails"
          component={EmployeeDetailsScreen}
        />
        <Stack.Screen
          name="CompanySettings"
          component={CompanySettingsScreen}
        />
        <Stack.Screen name="UserManagement" component={UserManagementScreen} />
        <Stack.Screen
          name="SecuritySettings"
          component={SecuritySettingsScreen}
        />
        <Stack.Screen
          name="PrivacyControls"
          component={PrivacyControlsScreen}
        />
        <Stack.Screen name="HelpSupport" component={HelpSupportScreen} />
        <Stack.Screen
          name="AboutHRMasterPro"
          component={AboutHRMasterProScreen}
        />
        <Stack.Screen
          name="AdminForgotPassword"
          component={AdminForgotPasswordScreen}
        />
        <Stack.Screen
          name="EmployeeLocationHistoryScreen"
          component={EmployeeLocationHistoryScreen}
        />
        {/* <Stack.Screen
          name="AdminPasswordOtpVerification"
          component={AdminPasswordOtpVerification}
        />
        <Stack.Screen
          name="AdminPasswordChange"
          component={AdminPasswordChangeScreen}
        /> */}
        <Stack.Screen
          name="ReimburseDetail"
          component={ReimburseDetailScreen}
        />
        <Stack.Screen name="LeaveDetail" component={LeaveDetailScreen} />
        <Stack.Screen name="AdminLeave" component={AdminLeaveScreen} />
        <Stack.Screen name="AdminReimburse" component={AdminReimburseScreen} />
        <Stack.Screen name="AdminAttendance" component={AdminAttendanceScreen} />
        <Stack.Screen name="EmployeeLeaveScreen" component={EmployeeLeaveScreen} />
        <Stack.Screen name="EmployeeReimburseScreen" component={EmployeeReimburseScreen} />
        <Stack.Screen name="EmployeeAttendanceScreen" component={EmployeeAttendanceScreen} />
        <Stack.Screen name="EmployeeDailyReportScreen" component={EmployeeDailyReportScreen} />
        <Stack.Screen
          name="HolidayCalendarScreen"
          component={HolidayCalendarScreen}
        />
        <Stack.Screen
          name="NotificationScreen"
          component={NotificationScreen}
        />
        <Stack.Screen
          name="AttendanceDetail"
          component={AttendanceDetailScreen}
        />
        <Stack.Screen
          name="AdminNotificationScreen"
          component={AdminNotificationScreen}
        />
        <Stack.Screen name="EmployeeAttendanceHistory" component={EmployeeAttendanceHistoryScreen} options={{ headerShown: false }}/>
        <Stack.Screen name="TaskDetail" component={TaskDetailsScreen} />
        <Stack.Screen name="EmployeeTaskScreen" component={EmployeeTaskScreen} />
        <Stack.Screen name="EmployeeTaskDetailScreen" component={EmployeeTaskDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
