import { EntityManager } from "typeorm";
import { Config } from "../../database/entity/Config";
import axios from "axios";

export class ConfigService {
  static async findConfig(entityManager: EntityManager, id: string) {
    const configRepo = entityManager.getRepository(Config);
    const config = await configRepo.findOne({ where: { id } });
    if (!config) {
      throw new Error("Config not found");
    }
    return config;
  }

  static async findConfigByKey(entityManager: EntityManager, key: string) {
    if (key == "EXCHANGE_RATE_USD") {
      return await this.getUsdExchangeRates(entityManager);
    }

    const configRepo = entityManager.getRepository(Config);
    const config = await configRepo.findOne({ where: { key } });
    if (!config) {
      throw new Error("Config not found");
    }
    return config;
  }

  static async listConfigs(entityManager: EntityManager) {
    const configRepo = entityManager.getRepository(Config);
    return configRepo.find();
  }

  static async createConfig(
    entityManager: EntityManager,
    data: Partial<Config>
  ) {
    const configRepo = entityManager.getRepository(Config);
    const config = configRepo.create(data);
    return await configRepo.save(config);
  }

  static async updateConfig(
    entityManager: EntityManager,
    id: string,
    data: Partial<Config>
  ) {
    const configRepo = entityManager.getRepository(Config);
    const config = await this.findConfig(entityManager, id);
    Object.assign(config, data);
    return await configRepo.save(config);
  }

  static async deleteConfig(entityManager: EntityManager, id: string) {
    const configRepo = entityManager.getRepository(Config);
    const config = await this.findConfig(entityManager, id);
    await configRepo.remove(config);
    return { success: true };
  }

  static async getUsdExchangeRates(entityManager: EntityManager) {
    const EXCHANGE_RATE_KEY = "EXCHANGE_RATE_USD";
    const EXCHANGE_RATE_API_URL =
      "https://api.exchangerate-api.com/v4/latest/usd";
    const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
    const configRepo = entityManager.getRepository(Config);
    let config = await configRepo.findOne({
      where: { key: EXCHANGE_RATE_KEY },
    });

    const now = new Date();

    if (!config) {
      // Not exist, fetch and save
      const response = await axios.get(EXCHANGE_RATE_API_URL);
      const rates = response.data.rates;
      config = configRepo.create({
        key: EXCHANGE_RATE_KEY,
        value: JSON.stringify(rates),
        description: "USD exchange rates",
        is_public: true,
      });
      await configRepo.save(config);
      return config;
    }

    // Check if updated_at is older than 12 hours
    const updatedAt = new Date(config.updated_at);
    if (now.getTime() - updatedAt.getTime() > TWELVE_HOURS_MS) {
      // Fetch and update
      const response = await axios.get(EXCHANGE_RATE_API_URL);
      const rates = response.data.rates;
      config.value = JSON.stringify(rates);
      config.updated_at = now;
      await configRepo.save(config);
      return config;
    }

    // Just return cached value
    return config;
  }
}
