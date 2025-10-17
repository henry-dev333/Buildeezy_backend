import { EntityManager } from "typeorm";
import { Job } from "../../database/entity/Job";
import { sendWhatsAppAlertToMultipleUsers } from "../../services/messageBird";
import { findPortfolioProjectsByUserIds } from "../user/findPortfolioProject";
import { findUsersByAudienceTypes } from "../user/findUser";

export function sendWhatsappAlertWhenAJobPosted({
  entityManager,
}: {
  entityManager: EntityManager;
}) {
  return async (createdJob: Job) => {
    // find job country and city
    const country = (createdJob.country as {name: string}).name;
    const city = (createdJob.city as {name: string}).name;

    console.log(`
      ================================================  
      country: ${country}
      city: ${city}
      ================================================  
      `);
   
    const jobTitle = createdJob.title;
 
    // user types
    const userTypes = ["contractor", "specialist"];
    const users = await findUsersByAudienceTypes({ entityManager })({
      userTypes: userTypes,
    }).getMany();

    // filter users by country and citys
    const filterUsersByCountryAndCity = users.filter((user) => {
      if (!user.country || !user.city) return true;
      return (user.country as {name: string})?.name === country && (user.city as {name: string})?.name === city;
    });

    console.log(`
      ================================================  
      country: ${country}
      city: ${city}
      filterUsersByCountryAndCity: ${JSON.stringify(filterUsersByCountryAndCity)}
      ================================================  
      `);

    // find portfolio projects of the users
    const _userIds = filterUsersByCountryAndCity.map((user) => user.id);

    console.log(`
      ================================================  
      _userIds: ${JSON.stringify(_userIds)}
      ================================================  
      `);

    const portfolioProjects = await findPortfolioProjectsByUserIds({ entityManager })({
      userIds: _userIds,
    });
    console.log(`
      ================================================  
      portfolioProjects: ${JSON.stringify(portfolioProjects)}
      ================================================  
      `);

    const userIdsWithMatchingPortfolioProjects = portfolioProjects
      .filter((portfolioProject) => portfolioProject.title.toLowerCase().includes(jobTitle.toLowerCase()))
      .map((portfolioProject) => portfolioProject.user.id);
      

    // find users who have portfolio projects which match the job title
    const usersWithMatchingPortfolioProjects = users.filter((user) => {
      return userIdsWithMatchingPortfolioProjects.includes(user.id);
    });

    console.log(`
      ================================================  
      usersWithMatchingPortfolioProjects: ${JSON.stringify(usersWithMatchingPortfolioProjects)}
      ================================================  
      `);

    // get user ids of users with matching portfolio projects
    const uniqueUsersWithMatchingPortfolioProjects = usersWithMatchingPortfolioProjects
      // filter duplicates by user id
      .filter((value, index, self) => self.findIndex((v) => v.id === value.id) === index);

    console.log(`
      ================================================  
      uniqueUsersWithMatchingPortfolioProjects: ${JSON.stringify(uniqueUsersWithMatchingPortfolioProjects)}
      ================================================  
      `);

    // send whatsapp notification
    // TODO need to check who gets the notification: contractor, professional, vender or all? does the owner get the notification?
    await sendWhatsAppAlertToMultipleUsers(
      "POST_JOB", 
      uniqueUsersWithMatchingPortfolioProjects.map((user) => ({
        phoneNumber: user.phoneNumber,
        receiverName: `${user.firstName} ${user.lastName || ""}`.trim(), // receiver_name
        appLink: `${process.env.FRONTEND_URL.replace(/^https:\/\//, "")}/all-jobs/view/${createdJob.id}`, // app_link
      })))
  };
}
