import { EntityManager } from "typeorm";
import { PortfolioProject } from "../../database/entity/PortfolioProject";
import { PortfolioFile } from "../../database/entity/PortfolioFile";
import { Job } from "../../database/entity/Job";

interface UpdatePortfolioProjectPayload {
  title?: string;
  role?: string;
  project_description?: string;
  skills?: string[];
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
  status?: string;
  files?: {
    name: string;
    url: string;
    type: string;
    size: number;
  }[];
}

export async function updatePortfolioProject(
  entityManager: EntityManager,
  projectId: number,
  data: UpdatePortfolioProjectPayload,
  userId: number
): Promise<PortfolioProject> {

  // Fetch the portfolio project and verify ownership
  const portfolioProject = await entityManager.findOne(PortfolioProject, {
    where: { id: projectId },
    relations: ["user", "files", "jobLink"],
  });

  if (!portfolioProject) {
    throw new Error(`Portfolio project with ID ${projectId} not found.`);
  }

  if (portfolioProject.user.id !== userId) {
    throw new Error("You are not authorized to update this portfolio project.");
  }

  // Update fields if provided
  if (data.title) portfolioProject.title = data.title;
  if (data.role) portfolioProject.role = data.role;
  if (data.project_description) portfolioProject.project_description = data.project_description;
  if (data.skills) portfolioProject.skills = data.skills;
  if (data.category) portfolioProject.category = data.category;
  if (data.status) portfolioProject.status = data.status;

  // Update thumbnail if provided
  if (data.thumbnail) portfolioProject.thumbnail = data.thumbnail;

  // If jobLink is provided, associate it
  if (data.jobLinkId) {
    const job = await entityManager.findOne(Job, { where: { id: data.jobLinkId } });
    if (!job) {
      throw new Error(`Job with ID ${data.jobLinkId} not found.`);
    }
    portfolioProject.jobLink = job;
  }

  // Update associated files if provided
  if (data.files) {
    const updatedFiles = data.files.map((file) => {
      const portfolioFile = new PortfolioFile();
      portfolioFile.name = file.name;
      portfolioFile.url = file.url;
      portfolioFile.type = file.type;
      portfolioFile.size = file.size;
      return portfolioFile;
    });

    portfolioProject.files = updatedFiles;
  }

  // Save the updated portfolio project
  const updatedProject = await entityManager.save(PortfolioProject, portfolioProject);

  return updatedProject;
}
