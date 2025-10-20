import swaggerUi from "swagger-ui-express";
import YAML from "yamljs";



const swaggerDocs = YAML.load("./docs/swagger.yaml");



export { swaggerUi, swaggerDocs };
