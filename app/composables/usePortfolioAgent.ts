import type {
  PortfolioAgentRequest,
  PortfolioAgentResponse,
} from "~/types/portfolio-agent";

export const usePortfolioAgent = () => {
  return (body: PortfolioAgentRequest) =>
    $fetch<PortfolioAgentResponse>("/api/portfolioAgent", {
      method: "POST",
      body,
    });
};
