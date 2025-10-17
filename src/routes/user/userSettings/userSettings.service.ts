import { EntityManager } from "typeorm";
import { User } from "../../../database/entity/User";
import { UserSettings } from "../../../database/entity/UserSettings";
import { sendMail, SUBJECTS, TEMPLATES } from "../../../services/mail";
import { sendWhatsAppAlert } from "../../../services/messageBird";

interface UserSettingsArgs {
  userId: number;
  isGlobalLocation: boolean;
  language: string;
  notificationPreferences: string[];
}
class UserSettingsService {
  static async saveUserSettings(
    entityManager: EntityManager,
    userSettings: UserSettingsArgs
  ) {
    const settingsRepo = entityManager.getRepository(UserSettings);
    try {
      let settings = await settingsRepo.findOne({
        where: { userId: userSettings.userId },
      });

      if (!settings) {
        settings = settingsRepo.create({
          userId: userSettings.userId,
          isGlobalLocation: userSettings.isGlobalLocation ?? false,
          language: userSettings.language ?? "English",
          notificationPreferences:
            userSettings.notificationPreferences?.join(",") ?? null,
        });
      } else {
        settings.isGlobalLocation = userSettings.isGlobalLocation;
        settings.userId = userSettings.userId;
        settings.language = userSettings.language;
        settings.notificationPreferences = userSettings.notificationPreferences?.join(",") ?? null;
      }
      return settingsRepo.save(settings);
    } catch (err) {
      throw new Error(err);
    }
  }

  static async notifySettingUpdate(payload: any, user: User) {
    const selectedNotifications = Array.isArray(payload.notificationPreferences)
      ? payload.notificationPreferences.join(", ")
      : "None"
      console.log('Selected Notifications:', selectedNotifications);

    const locationPreference = payload.isGlobalLocation ? "Global" : "Current location only"
    const language = payload.language ?? "English"
    const userName = `${user.firstName} ${user.lastName || ""}`.trim()

    try {
      await sendMail({
        identifier: TEMPLATES.SETTINGS_UPDATE,
        subject: SUBJECTS.SETTINGS_UPDATE,
        data: {
          userName,
          locationPreference,
          language,
          selectedNotifications,
        },
        to: user.email,
      })
    } catch (err) {
      // log the error but don't block the rest of the notification flow (e.g., WhatsApp)
      console.error('[UserSettingsService] sendMail failed on settings update:', err)
    }

    // send whatsapp notification to user
    try {
      const frontend = process.env.FRONTEND_URL || ''
      const appLink = frontend ? frontend.replace(/^https?:\/\//, "") : ''
      await sendWhatsAppAlert(
        {
          phoneNumber: user.phoneNumber,
          template: "SETTINGS_UPDATE",
          receiverName: userName, // receiver_name
          appLink // app_link
        }
      );
    } catch (err) {
      console.error('[UserSettingsService] sendWhatsAppAlert failed on settings update:', err)
    }
  }

  static async getUserSettings(entityManager: EntityManager, userId: number) {
    const settings = await entityManager.findOne(UserSettings, {
      where: { userId },
    });

    if (!settings) {
      throw new Error("User settings not found");
    }

    return settings;
  }
}

export default UserSettingsService;
