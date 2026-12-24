/** What a new algorithm starts with: it works, and shows the main things to use. */
export const BLANK = `"""Places each service in the server with the most room."""

import edge_sim_py as esp
from loguru import logger


def algorithm(parameters):
    """Runs in every step. parameters["current_step"] says which one."""
    for service in esp.Service.all():
        # Already in a server, or on its way to one
        if service.server or service.being_provisioned:
            continue

        servers = [s for s in esp.EdgeServer.all() if s.has_capacity_to_host(service)]
        if not servers:
            logger.info(f"No room for service {service.id}")
            continue

        best = max(servers, key=free_cpu)
        logger.info(f"Service {service.id} goes to server {best.id}")
        service.provision(best)


def free_cpu(server):
    return server.cpu - server.cpu_demand
`;
