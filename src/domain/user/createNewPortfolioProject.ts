import { EntityManager } from "typeorm";
import { PortfolioProject } from "../../database/entity/PortfolioProject";
import { User } from "../../database/entity/User";
import { PortfolioFile } from "../../database/entity/PortfolioFile";
import { Job } from "../../database/entity/Job";

interface CreatePortfolioProjectPayload {
  userId: number;
  title: string;
  role: string;
  project_description: string;
  skills: string[];
  jobLinkId?: string;
  thumbnail?: {
    url: string;
    type: string;
    size: number;
    dimensions: {
      width: number;
      height: number;
    };
  };
  category?: string;
  status: string;
  files?: {
    name: string;
    url: string;
    type: string;
    size: number;
  }[];
}

export async function createNewProject(
  entityManager: EntityManager,
  data: CreatePortfolioProjectPayload,
  userId: number
): Promise<PortfolioProject> {
  // Check if the user exists
  const user = await entityManager.findOne(User, { where: { id: userId } });
  if (!user) {
    throw new Error(`User with ID ${data.userId} not found`);
  }

  // Create a new PortfolioProject instance
  const portfolioProject = new PortfolioProject();
  portfolioProject.user = user;
  portfolioProject.title = data.title;
  portfolioProject.role = data.role;
  portfolioProject.project_description = data.project_description;
  portfolioProject.skills = data.skills;
  portfolioProject.category = data.category || null;
  portfolioProject.status = data.status;
  portfolioProject.thumbnail = data.thumbnail || null;

  // If jobLink is provided, associate it
  if (data.jobLinkId) {
    const job = await entityManager.findOne(Job, { where: { id: data.jobLinkId } });
    if (!job) {
      throw new Error(`Job with ID ${data.jobLinkId} not found`);
    }
    portfolioProject.jobLink = job;
  }

  // Handle associated files
  if (data.files && data.files.length > 0) {
    portfolioProject.files = data.files.map((file) => {
      const portfolioFile = new PortfolioFile();
      portfolioFile.name = file.name;
      portfolioFile.url = file.url;
      portfolioFile.type = file.type;
      portfolioFile.size = file.size;
      return portfolioFile;
    });
  }

  // Save the new PortfolioProject
  const savedProject = await entityManager.save(PortfolioProject, portfolioProject);

  return savedProject;
}
